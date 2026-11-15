/** Preços dos planos — fonte única, usada pela página de planos e pela API do Asaas. */
export type PlanoPago = "mensal" | "anual";

export const PRECOS: Record<PlanoPago, number> = {
  mensal: 39.9, // cobrado todo mês, recorrente
  anual: 348.0, // cobrança única (R$ 29/mês x 12), à vista ou parcelado no cartão
};

/** Preço "cheio" do anual (12 x mensal de referência), usado como preço-âncora riscado. */
export const PRECO_ANUAL_CHEIO = Math.round(PRECOS.mensal * 12 * 100) / 100;

export const formatBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
