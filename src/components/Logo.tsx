import { siteConfig } from '@/config/site';
export function LogoSimbolo({ size = 32, className }: { size?: number; className?: string }) {
 if (siteConfig.logo) return <img className={className} src={siteConfig.logo} width={size} height={size} alt="" style={{ objectFit: 'contain' }} />;
 return <svg className={className} width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect width="40" height="40" rx="12" fill="var(--accent)" /><path d="M20 12v18M9 11c4-1 8 0 11 3 3-3 7-4 11-3v16c-4-1-8 0-11 3-3-3-7-4-11-3V11Z" stroke="var(--accent-text)" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}
