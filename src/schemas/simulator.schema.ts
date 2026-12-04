import { z } from "zod";

// Valida os argumentos recebidos pelo simulador
export const simulatorSchema = z
  .object({
    paymentId: z.string().uuid("Identificador de pagamento inválido."),

    action: z.enum(["approve", "decline", "cancel", "expire", "refund"]),
  })
  .strict();

export type SimulatorInput = z.infer<typeof simulatorSchema>;
