const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');

let db, models, reports;
const cache = {};
function load(file) {
  const absolute = path.resolve(file);
  if (cache[absolute]) return cache[absolute];
  const module = {exports:{}};
  const code = ts.transpileModule(fs.readFileSync(absolute,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022, esModuleInterop:true}}).outputText;
  const run = async (text, values=[]) => (await db.query(text, values)).rows;
  vm.runInNewContext(code, {module, exports:module.exports, console, Date, RegExp, structuredClone,
    require(name) {
      if (name === '../database') return {
        query:run,
        transaction:fn=>db.transaction(tx=>fn(async(text,values=[]) => (await tx.query(text,values)).rows)),
      };
      if (name.startsWith('node:')) return require(name);
      const target=path.resolve(path.dirname(absolute),name);
      if(name.endsWith('.json')) return require(target);
      return load(target+'.ts');
    },
  }, {filename:absolute});
  return cache[absolute]=module.exports;
}

before(async()=>{
  db=new PGlite();
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())
    await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8'));
  models=load('src/lib/models.ts');
  reports=load('src/lib/db/reports.ts');
});
after(async()=>{ await db?.close(); });

test('migration creates private tables and blocks browser roles', async()=>{
  const rows=(await db.query("select tablename, rowsecurity from pg_tables where schemaname='app_private'")).rows;
  assert.equal(rows.length,18);
  assert.ok(rows.every(r=>r.rowsecurity));
  await db.exec('SET ROLE anon');
  try { await assert.rejects(db.query('select * from app_private.users'), /permission denied/); }
  finally { await db.exec('RESET ROLE'); }
});

test('users: defaults, normalized unique email, dates, parameterized filters and partial save', async()=>{
  const user=await models.UserModel.create({nome:' Teacher ',email:'TEACHER@example.com',senha:'hash'});
  assert.equal(user.nome,'Teacher');
  assert.equal(user.email,'teacher@example.com');
  assert.equal(user.planActive,false);
  await assert.rejects(models.UserModel.create({nome:'Other', email:'TEACHER@example.com'}),e=>e.code==='23505');
  const partial=await models.UserModel.findById(user._id).select('nome createdAt');
  assert.ok(partial.createdAt instanceof Date);
  assert.equal(partial.senha,undefined);
  partial.nome='Renamed'; await partial.save();
  const loaded=await models.UserModel.findById(user._id).lean();
  assert.equal(loaded.nome,'Renamed'); assert.equal(loaded.senha,'hash');
  assert.equal((await models.UserModel.find({email:"' OR true --"})).length,0);
  assert.equal((await models.UserModel.find({nome:{$regex:'renamed',$options:'i'}})).length,1);
  assert.equal((await models.UserModel.find({nome:/renamed/i})).length,1);
  assert.equal((await models.UserModel.find({_id:{$in:[]}})).length,0);
  assert.ok(await models.UserModel.countDocuments({planExpiresAt:{$ne:new Date('2000-01-01')}}));
});

test('course categories, nested question defaults, projection, population and SQL question count', async()=>{
  const course=await models.ConteudoModel.create({nome:'Piano',categoria:'Música'});
  const exercise=await models.ExercicioModel.create({titulo:'Acordes',conteudo_id:course._id,questoes:[{
    enunciado:'Teste',alternativas:{A:'a',B:'b',C:'c',D:'d'},respostaCorreta:'B',explicacao:'segredo',imagemExplicacao:'privada',
  }]});
  assert.equal(exercise.questoes[0].alternativas.E,'');
  assert.match(exercise.questoes[0]._id,/^[a-f\d]{24}$/);
  const safe=await models.ExercicioModel.findById(exercise._id).select('-questoes.respostaCorreta -questoes.explicacao -questoes.imagemExplicacao').populate('conteudo_id','nome categoria').lean();
  assert.equal(safe.conteudo_id.nome,'Piano');
  for(const field of ['respostaCorreta','explicacao','imagemExplicacao']) assert.equal(safe.questoes[0][field],undefined);
  const projected=await models.ExercicioModel.findById(exercise._id).select('questoes.enunciado').lean();
  assert.deepEqual(Object.keys(projected.questoes[0]),['enunciado']);
  assert.equal(await reports.questionCount(),1);
  await assert.rejects(models.ExercicioModel.create({titulo:'Inválido',conteudo_id:course._id,questoes:[{alternativas:{A:'a'}}]}));
});

test('upsert preserves defaults, uniqueness, setOnInsert and return-before claims', async()=>{
  const user=await models.UserModel.findOne({email:'teacher@example.com'});
  const filter={user_id:user._id,aula_id:'lesson-demo'};
  await models.ProgressoModel.updateOne(filter,{$set:{ultimo_acesso:new Date()}},{upsert:true});
  assert.equal((await models.ProgressoModel.findOne(filter)).concluido,false);
  const progress=await models.ProgressoModel.findOneAndUpdate(filter,{concluido:true},{new:true,upsert:true});
  assert.equal(progress.concluido,true);
  assert.equal(await models.ProgressoModel.countDocuments(filter),1);
  const concurrent={user_id:user._id,aula_id:'concurrent-lesson'};
  await Promise.all([
    models.ProgressoModel.updateOne(concurrent,{concluido:true},{upsert:true}),
    models.ProgressoModel.updateOne(concurrent,{concluido:true},{upsert:true}),
  ]);
  assert.equal(await models.ProgressoModel.countDocuments(concurrent),1);
  const notice=await models.AppNotificationModel.create({titulo:'Aviso',mensagem:'Teste'});
  const readFilter={userId:user._id,notificationId:notice._id};
  await models.NotificationReadModel.updateOne(readFilter,{$setOnInsert:{readAt:new Date('2026-01-01')}},{upsert:true});
  await models.NotificationReadModel.updateOne(readFilter,{$setOnInsert:{readAt:new Date('2026-02-01')}},{upsert:true});
  assert.equal((await models.NotificationReadModel.findOne(readFilter)).readAt.toISOString(),'2026-01-01T00:00:00.000Z');
  const payment=await models.PaymentModel.create({user_id:user._id,paymentId:'pay_test',amount:10,status:'PAID'});
  const claim={paymentId:'pay_test',reciboEnviadoEm:null};
  const first=await models.PaymentModel.findOneAndUpdate(claim,{reciboEnviadoEm:new Date()});
  assert.equal(first._id,payment._id); assert.equal(first.reciboEnviadoEm,null);
  assert.equal(await models.PaymentModel.findOneAndUpdate(claim,{reciboEnviadoEm:new Date()}),null);
});

test('SQL feedback and exercise reports, date filtering, ordering and deletion cascades', async()=>{
  const user=await models.UserModel.create({nome:'Student',email:'student@example.com'});
  await models.FeedbackModel.create({user_id:user._id,rating:5,likes_platform:'Sim',progress_feeling:'Estou evoluindo bem'});
  assert.equal((await reports.feedbackSummary()).positive,1);
  assert.equal((await reports.feedbackTrend(new Date('2020-01-01'))).length,1);
  const exercise=await models.ExercicioModel.findOne();
  await models.ExercicioRespostaModel.create({user_id:user._id,exercicio_id:exercise._id,questaoIndex:0,alternativaMarcada:'B',correta:true});
  const summary=await reports.exerciseSummary(user._id);
  assert.equal(summary[0].acertos,1);
  assert.equal(summary[0].respondidas,1);
  assert.equal((await reports.exerciseSummary('different-user')).length,0);
  assert.equal((await models.UserModel.find({$or:[{email:'student@example.com'},{email:'teacher@example.com'}],createdAt:{$gte:new Date('2020-01-01')}}).sort({nome:1}).skip(1).limit(1)).length,1);
  await models.UserModel.findByIdAndDelete(user._id);
  assert.equal(await models.FeedbackModel.countDocuments({user_id:user._id}),0);
  assert.equal(await models.ExercicioRespostaModel.countDocuments({user_id:user._id}),0);
});

test('increments, bulk operations and unknown fields fail safely',async()=>{
  const course=await models.ConteudoModel.findOne();
  const changed=await models.ConteudoModel.findByIdAndUpdate(course._id,{$inc:{totalAulas:2}},{new:true});
  assert.equal(changed.totalAulas,2);
  await models.ConteudoModel.updateMany({categoria:'Música'},{descricao:'Curso de música'});
  assert.equal((await models.ConteudoModel.findById(course._id)).descricao,'Curso de música');
  await assert.rejects(async()=>await models.UserModel.find({'email) OR TRUE --':'x'}),/Campo desconhecido/);
  const user=await models.UserModel.findOne();
  const notice=await models.AppNotificationModel.findOne();
  const op={updateOne:{filter:{userId:user._id,notificationId:notice._id},update:{$setOnInsert:{dismissedAt:new Date()}},upsert:true}};
  await models.NotificationDismissedModel.bulkWrite([op,op]);
  assert.equal(await models.NotificationDismissedModel.countDocuments(),1);
});

test('users.theme: aceita os temas da identidade e recusa valores desconhecidos', async()=>{
  const user=await models.UserModel.create({nome:'Tema',email:'tema@example.com',senha:'hash'});
  const set=(t)=>db.query('update app_private.users set theme=$1 where "_id"=$2',[t,user._id]);
  for (const t of ['caderno','lousa','madrugada','foco','sistema',null]) await set(t);
  await assert.rejects(set('dark'),/users_theme_check/);
});
