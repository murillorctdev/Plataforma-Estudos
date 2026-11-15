// Declaração de tipos para react-katex (sem @types disponível)
declare module 'react-katex' {
  import { FC } from 'react';

  export interface MathProps {
    math: string;
    block?: boolean;
    errorColor?: string;
    renderError?: (error: Error) => React.ReactElement;
    settings?: Record<string, unknown>;
  }

  export const InlineMath: FC<MathProps>;
  export const BlockMath: FC<MathProps>;
}
