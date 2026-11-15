/**
 * Simple in-memory rate limiter
 * Útil para ambientes serverless (vercel, aws lambda, etc)
 * Para produção com tráfego alto, considere usar Redis / Upstash
 */

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

/**
 * Obtém o IP do cliente de forma padronizada
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

/**
 * Escapa caracteres especiais de regex para prevenir ReDoS e Regex Injection
 */
export function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/**
 * Rate limit genérico baseado em identificador
 * @param identifier - IP ou user ID único
 * @param limit - Máximo de requisições permitidas
 * @param windowMs - Janela de tempo em ms (padrão: 1 minuto)
 * @returns true se permitido, false se limite excedido
 */
export function rateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const key = identifier;

  if (!store[key]) {
    store[key] = { count: 1, resetTime: now + windowMs };
    return true;
  }

  // Se a janela expirou, reseta o contador
  if (now > store[key].resetTime) {
    store[key] = { count: 1, resetTime: now + windowMs };
    return true;
  }

  // Incrementa o contador
  store[key].count++;

  // Verifica se excedeu o limite
  return store[key].count <= limit;
}

/**
 * Rate limit para autenticação (brute force protection)
 * Mais restritivo para login/register/admin attempts
 * @param identifier - IP ou user identifier
 * @returns true se permitido, false se limite excedido (max 10 por 10 min)
 */
export function authRateLimit(identifier: string): boolean {
  return rateLimit(`auth_${identifier}`, 10, 10 * 60 * 1000);
}

/**
 * Rate limit para checkout e pagamentos (proteção contra carding/fraude)
 */
export function checkoutRateLimit(identifier: string): boolean {
  return rateLimit(`checkout_${identifier}`, 5, 10 * 60 * 1000);
}

/**
 * Rate limit para APIs públicas
 * @param identifier - IP do cliente
 * @returns true se permitido, false se limite excedido
 */
export function apiRateLimit(identifier: string): boolean {
  // 120 requisições a cada minuto
  return rateLimit(`api_${identifier}`, 120, 60 * 1000);
}

/**
 * Limpa o store periodicamente para evitar memory leak
 */
export function cleanupRateLimitStore(): void {
  const now = Date.now();
  for (const key in store) {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  }
}

// Limpa automaticamente a cada 5 minutos
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupRateLimitStore, 5 * 60 * 1000);
}

