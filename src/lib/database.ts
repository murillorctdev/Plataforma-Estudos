import postgres from 'postgres';

// Only imported by server routes and scripts. Never expose DATABASE_URL to the browser.
const state = globalThis as typeof globalThis & { courseDatabase?: ReturnType<typeof postgres> };

export function getDatabase() {
  if (typeof window !== 'undefined') throw new Error('O banco só pode ser acessado pelo servidor.');
  if (!state.courseDatabase) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Configure DATABASE_URL com a conexão PostgreSQL do Supabase em .env.local.');
    state.courseDatabase = postgres(url, {
      ssl: 'require',
      prepare: false, // Compatible with Supabase's transaction pooler.
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return state.courseDatabase;
}

export async function connectDB() {
  await getDatabase()`select 1`;
}

export async function closeDB() {
  if (state.courseDatabase) await state.courseDatabase.end();
  delete state.courseDatabase;
}

export async function query(text: string, values: any[] = []): Promise<any[]> {
  return [...await getDatabase().unsafe(text, values)];
}

export async function transaction<T>(fn: (run: typeof query) => Promise<T>): Promise<T> {
  return getDatabase().begin(async sql => fn(async (text, values = []) => [...await sql.unsafe(text, values)])) as Promise<T>;
}
