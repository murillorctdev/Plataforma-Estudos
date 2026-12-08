import { forwardRef, type AnchorHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import Link, { type LinkProps } from 'next/link';
import { cx } from './icon';

type Look = {
  /** "flat": fundo levemente mais escuro, para agrupar dentro de outro cartão. */
  variant?: 'raised' | 'flat';
  padding?: 'normal' | 'tight' | 'none';
};

const look = ({ variant = 'raised', padding = 'normal' }: Look) => ({
  'data-variant': variant,
  'data-padding': padding === 'normal' ? undefined : padding,
});

type CardRootProps = Look & HTMLAttributes<HTMLDivElement> & { as?: 'div' | 'section' | 'article' };

const CardRoot = forwardRef<HTMLDivElement, CardRootProps>(function Card({ variant, padding, as = 'div', className, ...rest }, ref) {
  const Tag = as as 'div';
  return <Tag ref={ref} className={cx('ui-card', className)} {...look({ variant, padding })} {...rest} />;
});

type CardLinkProps = Look & LinkProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & { children: ReactNode };

/** Cartão inteiro clicável que leva a outra página. Ganha a sombra de hover. */
export const CardLink = forwardRef<HTMLAnchorElement, CardLinkProps>(function CardLink({ variant, padding, className, ...rest }, ref) {
  return <Link ref={ref} className={cx('ui-card', className)} {...look({ variant, padding })} {...rest} />;
});

function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ui-card-header', className)} {...rest} />;
}

function CardTitle({ as: Tag = 'h3', className, ...rest }: HTMLAttributes<HTMLHeadingElement> & { as?: 'h2' | 'h3' | 'h4' }) {
  return <Tag className={cx('ui-card-title', className)} {...rest} />;
}

function CardBody({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ui-card-body', className)} {...rest} />;
}

function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ui-card-footer', className)} {...rest} />;
}

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Body: CardBody,
  Footer: CardFooter,
});
