export function adminStudentFilters(now = Date.now()) {
  const day = 86_400_000;
  return {
    inativos: { ultimaAtividade: { $ne: null, $lt: new Date(now - 10 * day) } },
    vencendo: { planActive: true, planExpiresAt: { $gte: new Date(now), $lte: new Date(now + 7 * day) } },
  };
}
