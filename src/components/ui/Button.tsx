import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import Link, { type LinkProps } from 'next/link';
import { IconLoader2 } from '@tabler/icons-react';
import { ICON, cx } from './icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Look = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** "full" ocupa a largura do contêiner. */
  width?: 'auto' | 'full';
};

function lookProps({ variant = 'secondary', size = 'md', width = 'auto' }: Look) {
  return { 'data-variant': variant, 'data-size': size, 'data-width': width === 'full' ? 'full' : undefined };
}

type ButtonProps = Look &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    /** Mostra o indicador e bloqueia o clique, mantendo a largura do rótulo. */
    loading?: boolean;
  };

/** Ação na própria tela. Para navegar, use ButtonLink. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, width, loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx('ui-btn', className)}
      {...lookProps({ variant, size, width })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className="ui-btn-label" style={{ display: 'contents' }}>
        {children}
      </span>
      {loading && (
        <span className="ui-btn-spinner">
          <IconLoader2 {...ICON} />
          <span className="ui-sr-only">Carregando…</span>
        </span>
      )}
    </button>
  );
});

type ButtonLinkProps = Look & LinkProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & { children: ReactNode };

/** Navegação com cara de botão (mantém Ctrl+clique, abrir em nova aba etc.). */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant, size, width, className, children, ...rest },
  ref,
) {
  return (
    <Link ref={ref} className={cx('ui-btn', className)} {...lookProps({ variant, size, width })} {...rest}>
      {children}
    </Link>
  );
});

type IconButtonProps = Omit<ButtonProps, 'children' | 'width'> & {
  /** Obrigatório: é o único nome acessível do botão. */
  'aria-label': string;
  icon: ReactNode;
};

/** Botão só com ícone. O aria-label é obrigatório. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, variant = 'ghost', title, ...rest },
  ref,
) {
  return (
    <Button ref={ref} variant={variant} data-icon-only="" title={title ?? rest['aria-label']} {...rest}>
      {icon}
    </Button>
  );
});
