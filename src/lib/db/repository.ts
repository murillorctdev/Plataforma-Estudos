import { query, transaction } from '../database';
import definitions from './schema.json';
import { createId } from './ids';

type Row = Record<string, any>;
type Field = { type: string; required?: boolean; default?: any; trim?: boolean; lowercase?: boolean; enum?: any[]; min?: number; max?: number; children?: Record<string, Field>; ref?: string };
type Definition = { table: string; fields: Record<string, Field>; unique: string[][] };
const schemas = definitions as Record<string, Definition>;
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
const table = (s: Definition) => 'app_private.' + quote(s.table);
const getPath = (o: any, path: string) => path.split('.').reduce((v, k) => v?.[k], o);
function setPath(o: Row, path: string, value: any) {
  const parts = path.split('.');
  const last = parts.pop()!;
  let current = o;
  for (const key of parts) current = current[key] ??= {};
  current[last] = value;
}

function normalize(fields: Record<string, Field>, data: Row, creating: boolean): Row {
  const result: Row = {};
  for (const [name, field] of Object.entries(fields)) {
    let value = getPath(data, name);
    if (value === undefined && creating) {
      if (name === '_id') value = createId();
      else if (field.default !== undefined) value = field.default === '$now' ? new Date() : structuredClone(field.default);
    }
    if (value === undefined) {
      if (creating && field.required) throw new Error(`Campo obrigatório: ${name}`);
      continue;
    }
    if (value === null) {
      if (field.required) throw new Error(`Campo obrigatório: ${name}`);
    } else {
      if (field.type === 'text') {
        value = String(value);
        if (field.trim) value = value.trim();
        if (field.lowercase) value = value.toLowerCase();
        if (field.required && !value) throw new Error(`Campo obrigatório: ${name}`);
      }
      if (field.type === 'double precision') {
        value = Number(value);
        if (!Number.isFinite(value)) throw new Error(`Número inválido: ${name}`);
      }
      if (field.type === 'boolean' && typeof value !== 'boolean') throw new Error(`Booleano inválido: ${name}`);
      if (field.type === 'timestamptz') {
        value = new Date(value);
        if (Number.isNaN(value.getTime())) throw new Error(`Data inválida: ${name}`);
      }
      if (field.enum && !field.enum.includes(value)) throw new Error(`Valor inválido: ${name}`);
      if (field.min !== undefined && value < field.min || field.max !== undefined && value > field.max) throw new Error(`Valor fora do intervalo: ${name}`);
      if (field.children) {
        if (!Array.isArray(value)) throw new Error(`Lista inválida: ${name}`);
        value = value.map(item => normalize(field.children!, item, true));
      }
    }
    setPath(result, name, value);
  }
  return result;
}

class SQL {
  values: any[] = [];
  constructor(readonly schema: Definition) {}
  param(value: any, field?: Field) {
    this.values.push(value === undefined ? null : field?.type === 'jsonb' && value !== null ? JSON.stringify(value) : value instanceof Date ? value.toISOString() : value);
    return '$' + this.values.length + (field?.type === 'jsonb' ? '::jsonb' : '');
  }
  field(name: string) {
    if (!this.schema.fields[name]) throw new Error(`Campo desconhecido: ${name}`);
    return quote(name);
  }
  filter(filter: Row = {}): string {
    const clauses = Object.entries(filter).map(([key, value]): string => {
      if (key === '$or' || key === '$and') {
        if (!Array.isArray(value)) throw new Error('Filtro lógico inválido');
        return value.length ? '(' + value.map(f => this.filter(f)).join(key === '$or' ? ' OR ' : ' AND ') + ')' : key === '$or' ? 'FALSE' : 'TRUE';
      }
      const col = this.field(key);
      const eq = (v: any, not = false) => `${col} IS ${not ? '' : 'NOT '}DISTINCT FROM ${this.param(v, this.schema.fields[key])}`;
      if (value instanceof RegExp) return `${col} ${value.ignoreCase ? '~*' : '~'} ${this.param(value.source)}`;
      if (value === null || typeof value !== 'object' || value instanceof Date) return eq(value);
      return '(' + Object.entries(value).filter(([op]) => op !== '$options').map(([op,v]: [string, any]) => {
        if (op === '$eq' || op === '$ne') return eq(v, op === '$ne');
        if (op === '$in' || op === '$nin') {
          if (!Array.isArray(v)) throw new Error('Filtro de lista inválido');
          const clause = v.length ? '(' + v.map(item => eq(item)).join(' OR ') + ')' : 'FALSE';
          return op === '$nin' ? `NOT (${clause})` : clause;
        }
        if (op === '$regex') return `${col} ${value.$options?.includes('i') ? '~*' : '~'} ${this.param(v)}`;
        const operator = ({$gt:'>', $gte:'>=', $lt:'<', $lte:'<='} as Row)[op];
        if (!operator) throw new Error(`Operador não suportado: ${op}`);
        return `${col} ${operator} ${this.param(v, this.schema.fields[key])}`;
      }).join(' AND ') + ')';
    });
    return clauses.length ? clauses.join(' AND ') : 'TRUE';
  }
  order(sort: Row) {
    return Object.keys(sort).length ? ' ORDER BY ' + Object.entries(sort).map(([k,v]) => this.field(k) + (v === -1 ? ' DESC NULLS LAST' : ' ASC NULLS FIRST')).join(', ') : '';
  }
}

// Projection also handles nested question fields, keeping answer keys out of student responses.
function project(row: Row, selection: string): Row {
  if (!selection) return row;
  const tokens = selection.split(/\s+/).filter(Boolean);
  const excluding = tokens.every(t => t.startsWith('-'));
  function walk(value: any, paths: string[][], exclude: boolean): any {
    if (Array.isArray(value)) return value.map(v => walk(v, paths, exclude));
    if (!value || typeof value !== 'object' || value instanceof Date) return value;
    const output: Row = exclude ? { ...value } : {};
    for (const key of new Set(paths.map(p => p[0]))) {
      const rest = paths.filter(p => p[0] === key).map(p => p.slice(1));
      if (rest.some(p => !p.length)) {
        if (exclude) delete output[key];
        else if (key in value) output[key] = value[key];
      } else if (key in value) output[key] = walk(value[key], rest, exclude);
    }
    return output;
  }
  const output = walk(row, tokens.map(t => t.replace(/^-/, '').split('.')), excluding);
  if (!tokens.includes('-_id')) output._id = row._id;
  return output;
}

class Result<T> implements PromiseLike<T> {
  private selection = '';
  private ordering: Row = {};
  private take?: number;
  private offset = 0;
  private plain = false;
  private joins: [string,string][] = [];
  private promise?: Promise<T>;
  constructor(private schema: Definition, private execute: (sort: Row, limit?: number, skip?: number) => Promise<any>, private many = false) {}
  select(value: string) { this.selection = value; return this; }
  sort(value: Row) { this.ordering = value; return this; }
  limit(value: number) { if (!Number.isInteger(value) || value < 0) throw new Error('Limite inválido'); this.take = value || undefined; return this; }
  skip(value: number) { if (!Number.isInteger(value) || value < 0) throw new Error('Offset inválido'); this.offset = value; return this; }
  lean<U = T>(): Result<U> { this.plain = true; return this as unknown as Result<U>; }
  populate(field: string, selection: string) { this.joins.push([field, selection]); return this; }
  async exec(): Promise<T> {
    const data = await this.execute(this.ordering, this.take, this.offset);
    const rows: Row[] = this.many ? data : data ? [data] : [];
    for (const [field, selection] of this.joins) {
      const ref = this.schema.fields[field]?.ref;
      if (!ref) throw new Error('Relacionamento desconhecido');
      const ids = [...new Set(rows.map(row => row[field]).filter(Boolean))];
      const related = await repositories[ref].find({_id: {$in: ids}}).select(selection).lean();
      for (const row of rows) row[field] = related.find((r: Row) => r._id === row[field]) ?? null;
    }
    const result = rows.map(row => {
      for (const [name, field] of Object.entries(this.schema.fields)) if (field.type === 'timestamptz' && row[name]) row[name] = new Date(row[name]);
      const selected = project(row, this.selection);
      return this.plain ? selected : document(this.schema, selected);
    });
    return (this.many ? result : result[0] ?? null) as T;
  }
  then<A = T, B = never>(yes?: ((value:T)=>A|PromiseLike<A>) | null, no?: ((reason:any)=>B|PromiseLike<B>) | null): Promise<A|B> {
    return (this.promise ??= this.exec()).then(yes, no);
  }
  catch<B = never>(no: (reason:any)=>B|PromiseLike<B>) { return this.then(undefined, no); }
}

function document(schema: Definition, row: Row) {
  let original = JSON.stringify(row);
  Object.defineProperties(row, {
    toObject: { value: () => ({...row}) },
    save: { value: async () => {
      const old = JSON.parse(original);
      const changed = Object.fromEntries(Object.entries(row).filter(([k,v]) => k !== '_id' && JSON.stringify(v) !== JSON.stringify(old[k])));
      if (Object.keys(changed).length) await update(schema, {_id: row._id}, changed, {}, false);
      original = JSON.stringify(row);
      return row;
    } },
  });
  return row;
}

async function insert(schema: Definition, input: Row, run = query) {
  const row = normalize(schema.fields, input, true);
  const sql = new SQL(schema);
  const keys = Object.keys(row);
  const rows = await run(`INSERT INTO ${table(schema)} (${keys.map(quote).join(',')}) VALUES (${keys.map(k => sql.param(row[k], schema.fields[k])).join(',')}) RETURNING *`, sql.values);
  return rows[0];
}

async function update(schema: Definition, filter: Row, input: Row, options: Row, many: boolean) {
  if (Array.isArray(input)) throw new Error('Use atualizações SQL explícitas para pipelines.');
  const set = normalize(schema.fields, input.$set ?? Object.fromEntries(Object.entries(input).filter(([k])=>!k.startsWith('$'))), false);
  const increments: Row = input.$inc ?? {};
  for (const [key, value] of Object.entries(increments)) if (schema.fields[key]?.type !== 'double precision' || !Number.isFinite(value)) throw new Error('Incremento inválido');
  for (const op of Object.keys(input).filter(k => k.startsWith('$'))) if (!['$set','$inc','$setOnInsert'].includes(op)) throw new Error(`Atualização não suportada: ${op}`);
  return transaction(async run => {
    // Serialize writes per table, including first insert, so upsert/claim operations are atomic.
    await run('SELECT pg_advisory_xact_lock(hashtext($1))', [schema.table]);
    const select = new SQL(schema);
    const before = await run(`SELECT * FROM ${table(schema)} WHERE ${select.filter(filter)}${many ? '' : ' LIMIT 1'} FOR UPDATE`, select.values);
    if (!before.length) {
      if (!options.upsert) return { rows: [], before: [], matchedCount: 0, modifiedCount: 0 };
      const base = Object.fromEntries(Object.entries(filter).filter(([k,v]) => !k.startsWith('$') && (v === null || typeof v !== 'object' || v instanceof Date)));
      const created = {...base, ...input.$setOnInsert, ...set};
      for (const [key,value] of Object.entries(increments)) created[key] = (created[key] ?? schema.fields[key].default ?? 0) + value;
      const row = await insert(schema, created, run);
      return {rows:[row], before:[], matchedCount:0, modifiedCount:0, upsertedCount:1};
    }
    if (schema.fields.updatedAt) set.updatedAt = new Date();
    const sql = new SQL(schema);
    const assignments = Object.entries(set).filter(([k]) => k !== '_id').map(([k,v]) => `${sql.field(k)} = ${sql.param(v, schema.fields[k])}`);
    for (const [k,v] of Object.entries(increments)) assignments.push(`${sql.field(k)} = COALESCE(${sql.field(k)},0) + ${sql.param(v)}`);
    const rows = assignments.length ? await run(`UPDATE ${table(schema)} SET ${assignments.join(',')} WHERE ${sql.filter({_id:{$in:before.map(r=>r._id)}})} RETURNING *`, sql.values) : before;
    return {rows, before, matchedCount: before.length, modifiedCount: assignments.length ? rows.length : 0};
  });
}

export const repositories: Record<string, ReturnType<typeof repository>> = {};
export function repository(name: string) {
  const schema = schemas[name];
  if (!schema) throw new Error('Tabela desconhecida');
  const read = (filter: Row, many: boolean) => new Result<any>(schema, async (sort, limit, skip) => {
    const sql = new SQL(schema);
    const rows = await query(`SELECT * FROM ${table(schema)} WHERE ${sql.filter(filter)}${sql.order(sort)}${!many ? ' LIMIT 1' : limit ? ' LIMIT ' + sql.param(limit) : ''}${skip ? ' OFFSET ' + sql.param(skip) : ''}`, sql.values);
    return many ? rows : rows[0] ?? null;
  }, many);
  const change = (filter: Row, data: Row, options: Row = {}) => new Result<any>(schema, async () => {
    const result = await update(schema, filter, data, options, false);
    return (options.new ? result.rows : result.before)[0] ?? null;
  });
  const remove = async (filter: Row, many: boolean) => {
    const sql = new SQL(schema);
    return query(`DELETE FROM ${table(schema)} WHERE "_id" IN (SELECT "_id" FROM ${table(schema)} WHERE ${sql.filter(filter)}${many ? '' : ' LIMIT 1'}) RETURNING *`, sql.values);
  };
  const repo = {
    find: (filter: Row = {}) => read(filter, true) as Result<Row[]>,
    findOne: (filter: Row = {}) => read(filter, false),
    findById: (id: string) => read({_id:id}, false),
    create: async (input: Row): Promise<any> => document(schema, await insert(schema, input)),
    countDocuments: async (filter: Row = {}) => {
      const sql = new SQL(schema);
      const rows = await query(`SELECT count(*)::int AS n FROM ${table(schema)} WHERE ${sql.filter(filter)}`, sql.values);
      return rows[0].n as number;
    },
    exists: async (filter: Row) => !!await read(filter, false),
    findOneAndUpdate: change,
    findByIdAndUpdate: (id: string, data: Row, options: Row = {}) => change({_id:id},data,options),
    updateOne: (filter: Row, data: Row, options: Row = {}) => update(schema, filter, data, options, false),
    updateMany: (filter: Row, data: Row, options: Row = {}) => update(schema, filter, data, options, true),
    deleteMany: async (filter: Row) => ({deletedCount:(await remove(filter,true)).length}),
    deleteOne: async (filter: Row) => ({deletedCount:(await remove(filter,false)).length}),
    findByIdAndDelete: async (id: string) => (await remove({_id:id},false))[0] ?? null,
    bulkWrite: async (ops: Row[]) => { for (const op of ops) { if (!op.updateOne) throw new Error('Operação em lote não suportada'); await update(schema,op.updateOne.filter,op.updateOne.update,op.updateOne,false); } },
  };
  repositories[name] = repo;
  return repo;
}
