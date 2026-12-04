import { z } from "zod";

// Validação dos dados para cadastro de cartão
export const createCardSchema = z
  .object({
    customerId: z.string().uuid("Identificador de cliente inválido."),

    cardholderName: z
      .string()
      .trim()
      .min(3, "Informe um nome válido.")
      .max(120),

    brand: z.enum(["visa", "mastercard", "elo", "amex", "hipercard"]),

    lastFourDigits: z
      .string()
      .regex(/^\d{4}$/, "Informe exatamente quatro dígitos."),

    expirationMonth: z
      .number()
      .int()
      .min(1, "Mês inválido.")
      .max(12, "Mês inválido."),

    expirationYear: z
      .number()
      .int()
      .min(new Date().getFullYear())
      .max(new Date().getFullYear() + 20),
  })
  .strict()
  .refine(
    (data) => {
      const now = new Date();

      return (
        data.expirationYear > now.getFullYear() ||
        (data.expirationYear === now.getFullYear() &&
          data.expirationMonth >= now.getMonth() + 1)
      );
    },

    {
      message: "O cartão está vencido.",
      path: ["expirationMonth"],
    },
  );

// Validação do ID do cartão
export const cardIdSchema = z.object({
  id: z.string().uuid("Identificador de cartão inválido."),
});

// Tipo dos dados de cadastro
export type CreateCardInput = z.infer<typeof createCardSchema>;
