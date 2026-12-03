import { z } from "zod";

export const createPaymentSchema = z
  .object({
    customerId: z.string().uuid("Identificador de cliente inválido."),
    productId: z.string().uuid("Identificador de produto inválido."),
    method: z.enum(["PIX", "CREDIT_CARD", "BOLETO"]),
  })
  .strict();

// Validação do identificador de pagamento
export const paymentIdSchema = z.object({
  id: z.string().uuid("Identificador de pagamento inválido."),
});

// Validação da chave de idempotência
export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, "Chave de idempotência inválido.")
  .max(128, "Chave de idempotência muito longa.");

// Tipo dos dados de criação de pagamento
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
