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

// Valida os filtros e a paginação da listagem de pagamentos
export const listPaymentsSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    customerId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    method: z.enum(["PIX", "CREDIT_CARD", "BOLETO"]).optional(),

    status: z
      .enum([
        "CREATED",
        "PENDING",
        "APPROVED",
        "DECLINED",
        "CANCELLED",
        "EXPIRED",
        "REFUNDED",
        "UNKNOWN",
        "FAILED",
      ])
      .optional(),

    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),

    sortBy: z
      .enum(["createdAt", "updatedAt", "amountInCents"])
      .default("createdAt"),

    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict()
  .refine(
    (data) => {
      // Verifica se o intervalo de datas é válido
      if (data.startDate && data.endDate) {
        return new Date(data.startDate) <= new Date(data.endDate);
      }

      return true;
    },

    {
      message: "A data inicial não pode ser posterior à data final.",
      path: ["endDate"],
    },
  );

export type ListPaymentsInput = z.infer<typeof listPaymentsSchema>;
