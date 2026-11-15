import { NextRequest, NextResponse } from "next/server";

// O middleware roda no Edge Runtime, que NÃO suporta Node.js puro.
// Por isso, NÃO importamos jsonwebtoken aqui.
// A validação do JWT é feita dentro de cada route handler (que roda em Node.js).

export function middleware(req: NextRequest) {
  // Apenas permite que todas as requisições passem.
  // A autenticação é verificada dentro de cada API route handler.
  return NextResponse.next();
}

// Configura o matcher para onde o middleware deve rodar
export const config = {
  matcher: ["/api/:path*", "/admin/:path*", "/perfil/:path*"],
};
