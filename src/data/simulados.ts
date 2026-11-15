import type { Simulado } from "@/types";
import { SIMULADO_GERAL_1ANO } from "./simulado-geral-1ano";

/** Simulados do site. Para gravar/atualizar no banco: admin → POST /api/admin/simulados { seedId }. */
export const SIMULADOS_SEED: Simulado[] = [
  SIMULADO_GERAL_1ANO,
];
