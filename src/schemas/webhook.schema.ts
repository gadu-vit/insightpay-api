import { z } from "zod";

// Tipos de eventos aceitos pela API
export const webhookEventSchema = z
  .object({
    eventId: z.string().trim().min(1).max(128),

    event: z.enum([
      "payment.approved",
      "payment.declined",
      "payment.cancelled",
      "payment.expired",
      "payment.refunded",
    ]),

    data: z
      .object({
        gatewayId: z.string().trim().min(1).max(128),

        status: z.enum([
          "approved",
          "declined",
          "cancelled",
          "expired",
          "refunded",
        ]),

        amount: z.number().int().positive().max(2147483647),

        currency: z.literal("BRL"),
      })
      .strict(),

    timestamp: z.string().datetime(),
  })
  .strict()
  .refine(
    (data) => {
      return data.event === `payment.${data.data.status}`;
    },

    {
      message: "O evento informado não corresponde ao status.",
      path: ["event"],
    },
  );

export type WebhookEventInput = z.infer<typeof webhookEventSchema>;
