import { query } from '../database';

export async function questionCount() {
  const rows = await query(`SELECT COALESCE(sum(jsonb_array_length(COALESCE(questoes, '[]'::jsonb))), 0)::int AS total FROM app_private.exercicios`);
  return rows[0].total as number;
}

export async function feedbackSummary() {
  const rows = await query(`SELECT COALESCE(avg(rating), 0)::float8 AS avg,
    count(*) FILTER (WHERE rating >= 4)::int AS positive,
    count(*) FILTER (WHERE rating = 3)::int AS neutral,
    count(*) FILTER (WHERE rating <= 2)::int AS negative FROM app_private.feedbacks`);
  return rows[0];
}

export async function feedbackTrend(since: Date) {
  return query(`SELECT to_char("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "_id",
    avg(rating)::float8 AS avg, count(*)::int AS count FROM app_private.feedbacks
    WHERE "createdAt" >= $1 GROUP BY 1 ORDER BY 1`, [since.toISOString()]);
}

export async function exerciseSummary(userId: string) {
  return query(`SELECT exercicio_id AS "_id", count(*)::int AS respondidas,
    count(*) FILTER (WHERE correta)::int AS acertos FROM app_private.exerciciorespostas
    WHERE user_id = $1 GROUP BY exercicio_id`, [userId]);
}
