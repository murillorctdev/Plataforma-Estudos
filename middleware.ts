import { NextRequest, NextResponse } from "next/server";

// O middleware roda no Edge Runtime, que NÃO suporta Node.js puro.
// A validação do JWT continua dentro de cada route handler (Node.js).
// Aqui só barramos robôs de raspagem conhecidos antes de chegarem às APIs.

const SCRAPER_UA =
  /(python-requests|python-urllib|aiohttp|httpx|scrapy|go-http-client|libwww-perl|wget|GPTBot|CCBot|Bytespider|ClaudeBot|anthropic-ai|PerplexityBot|Diffbot|omgili)/i;

// Crons e webhooks (Vercel, Asaas, Kiwify, Resend) passam sempre.
const LIVRE = /^\/api\/(cron\/|webhooks?\b|.*webhook)/;

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/") && !LIVRE.test(pathname)) {
    const ua = req.headers.get("user-agent") || "";
    if (!ua || SCRAPER_UA.test(ua)) {
      return new NextResponse(null, { status: 403 });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*", "/perfil/:path*"],
};
