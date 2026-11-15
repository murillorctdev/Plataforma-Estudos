/**
 * Utilitários para extrair a duração real de um vídeo do YouTube a partir
 * da própria URL — sem precisar de uma API key do Google/YouTube Data API.
 *
 * Como funciona: a página pública de "watch" do YouTube embute um bloco
 * JSON (`ytInitialPlayerResponse`) com `videoDetails.lengthSeconds`. Isso é
 * a mesma informação que qualquer visitante já vê no player (a duração
 * exibida no canto do vídeo) — só estamos lendo esse metadado público em
 * vez de exigir que alguém digite a duração manualmente toda vez que
 * cadastra um vídeo novo.
 *
 * Se o formato da página do YouTube mudar e o parsing falhar, as funções
 * aqui retornam `null` — quem chama deve tratar isso como "não foi possível
 * obter a duração automaticamente" (nunca deve derrubar o cadastro/edição
 * da aula por causa disso).
 */

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** Formata segundos totais em "M:SS" ou "H:MM:SS", igual ao padrão já usado no site. */
export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Busca a duração real (em segundos) de um vídeo do YouTube a partir do
 * seu ID. Retorna `null` se não conseguir determinar (vídeo privado/
 * removido, mudança no formato da página, falha de rede, etc.).
 */
export async function getYouTubeDurationSeconds(videoId: string): Promise<number | null> {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        // Alguns User-Agents recebem uma página simplificada sem o bloco
        // ytInitialPlayerResponse — um UA de navegador desktop comum evita isso.
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
      },
      // Nunca deixa isso preso indefinidamente — cadastro/edição de aula
      // não pode ficar refém de uma resposta lenta do YouTube.
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const html = await res.text();
    const match = html.match(/"lengthSeconds":"(\d+)"/);
    if (!match) return null;

    const seconds = parseInt(match[1], 10);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  } catch {
    // Timeout, rede fora do ar, YouTube bloqueando a requisição, etc. —
    // falha silenciosa, quem chama decide o fallback.
    return null;
  }
}

/**
 * Dado um video_url (qualquer formato aceito no site), tenta resolver a
 * duração já formatada ("M:SS"/"H:MM:SS"). Retorna `null` se não for uma
 * URL do YouTube reconhecível ou se a busca falhar.
 */
export async function resolveDuracaoFromVideoUrl(videoUrl: string): Promise<string | null> {
  const videoId = extractYouTubeId(videoUrl);
  if (!videoId) return null;
  const seconds = await getYouTubeDurationSeconds(videoId);
  if (seconds === null) return null;
  return formatDuration(seconds);
}
