import { z } from "zod";

export const createPaymentSchema = z
  .object({
    customerId: z.string().uuid("Identificador de cliente inválido."),

    productId: z.string().uuid("Identificador de produto inválido."),

    method: z.enum(["PIX", "CREDIT_CARD", "BOLETO"]),

    savedPaymentMethodId: z
      .string()
      .uuid("Identificador de cartão inválido.")
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    // Pagamento por cartão exige um cartão cadastrado
    if (data.method === "CREDIT_CARD" && !data.savedPaymentMethodId) {
      ctx.addIssue({
        code: "custom",
        message: "Selecione um cartão para realizar o pagamento.",
        path: ["savedPaymentMethodId"],
      });
    }

    // PIX e boleto não devem receber um cartão
    if (data.method !== "CREDIT_CARD" && data.savedPaymentMethodId) {
      ctx.addIssue({
        code: "custom",
        message: "Este método de pagamento não utiliza cartão.",
        path: ["savedPaymentMethodId"],
      });
    }
  });

export const paymentIdSchema = z.object({
  id: z.string().uuid("Identificador de pagamento inválido."),
});

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, "Chave de idempotência inválida.")
  .max(128, "Chave de idempotência muito longa.");

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
