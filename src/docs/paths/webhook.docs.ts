import { schemaRef, responseRef, jsonResponse } from "../components/helpers";

// Identificadores ilustrativos
const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";
const gatewayId = "payments_a8683418f72c6db7";
const eventId = "1562ab65-d6f7-457f-8b7e-9bc89b5199e6";

// Exemplo reutilizável de evento de aprovação
const approvedExample = {
  eventId,
  event: "payment.approved",

  data: {
    gatewayId,
    status: "approved",
    amount: 9990,
    currency: "BRL",
  },

  timestamp: "2026-12-04T12:00:00.000Z",
};

// Exemplo de evento de recusa
const declinedExample = {
  ...approvedExample,
  eventId: "27e169f7-7950-44ec-b652-5912899b61c8",
  event: "payment.declined",

  data: {
    ...approvedExample.data,
    status: "declined",
  },
};

// Exemplo de evento de cancelamento
const cancelledExample = {
  ...approvedExample,
  eventId: "ef715143-b9a0-43ed-b7fa-faede6bf7f82",
  event: "payment.cancelled",

  data: {
    ...approvedExample.data,
    status: "cancelled",
  },
};

// Exemplo de evento de expiração
const expiredExample = {
  ...approvedExample,
  eventId: "eac19745-7ede-41a1-a981-aefa995c5ecf",
  event: "payment.expired",

  data: {
    ...approvedExample.data,
    status: "expired",
  },
};

// Exemplo de evento de estorno
const refundedExample = {
  ...approvedExample,
  eventId: "ba4fcd15-ff86-4561-8d5c-834c53fc7532",
  event: "payment.refunded",

  data: {
    ...approvedExample.data,
    status: "refunded",
  },
};

// Documentação do endpoint de webhooks
export const webhookPaths = {
  "/api/v1/webhooks/payments": {
    post: {
      tags: ["Webhooks"],

      summary: "Receber evento de pagamento",

      description:
        "Recebe notificações de alteração de status de pagamentos. " +
        "Valida a assinatura HMAC-SHA256, a estrutura do evento, " +
        "o valor, a moeda e as transições de status permitidas. " +
        "Eventos duplicados são tratados de forma idempotente. " +
        "O processamento do evento, a atualização do pagamento " +
        "e o registro do histórico ocorrem em uma transação. " +
        "Os valores monetários são expressos em centavos. " +
        "Este contrato de webhook foi implementado pela InsightPay API " +
        "para simular notificações de pagamento. " +
        "Não representa um webhook nativo do gateway Juntos Se Faz. " +
        "Para simular um evento válido, utilize o comando " +
        "npm run webhook:simulate -- <paymentId> <action>.",

      operationId: "receivePaymentWebhook",

      // Assinatura obrigatória do evento
      parameters: [
        {
          name: "X-Webhook-Signature",

          in: "header",

          required: true,

          description:
            "Assinatura HMAC-SHA256 do corpo original da requisição, " +
            "gerada utilizando o WEBHOOK_SECRET. " +
            "Deve ser representada por 64 caracteres hexadecimais. " +
            "Qualquer alteração no corpo exige uma nova assinatura.",

          schema: {
            type: "string",
            minLength: 64,
            maxLength: 64,
            pattern: "^[a-fA-F0-9]{64}$",
          },
        },
      ],

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: schemaRef("WebhookEvent"),

            // Eventos suportados pela aplicação
            examples: {
              approved: {
                summary: "Pagamento aprovado",
                value: approvedExample,
              },

              declined: {
                summary: "Pagamento recusado",
                value: declinedExample,
              },

              cancelled: {
                summary: "Pagamento cancelado",
                value: cancelledExample,
              },

              expired: {
                summary: "Pagamento expirado",
                value: expiredExample,
              },

              refunded: {
                summary: "Pagamento estornado",
                value: refundedExample,
              },
            },
          },
        },
      },

      responses: {
        // Evento processado ou duplicado
        "200": {
          description:
            "Evento recebido com sucesso ou identificado como duplicado.",

          content: {
            "application/json": {
              schema: schemaRef("WebhookResponse"),

              examples: {
                processed: {
                  summary: "Evento processado",

                  value: {
                    received: true,
                    duplicate: false,
                    eventId,
                    paymentId,
                    status: "APPROVED",
                  },
                },

                duplicate: {
                  summary: "Evento já processado",

                  value: {
                    received: true,
                    duplicate: true,
                    eventId,
                    paymentId,
                  },
                },
              },
            },
          },
        },

        // Erros de validação
        "400": {
          description: "Estrutura ou conteúdo do evento inválido.",

          content: {
            "application/json": {
              schema: {
                anyOf: [
                  schemaRef("ValidationError"),
                  schemaRef("ErrorResponse"),
                ],
              },

              examples: {
                invalidEvent: {
                  summary: "Evento incompatível com o status",

                  value: {
                    error: {
                      code: "VALIDATION_ERROR",
                      message: "Dados inválidos.",
                      details: [
                        {
                          field: "event",
                          message:
                            "O evento informado não corresponde ao status.",
                        },
                      ],
                    },
                  },
                },

                invalidJson: {
                  summary: "JSON inválido",

                  value: {
                    error: {
                      code: "INVALID_JSON",
                      message: "JSON inválido.",
                    },
                  },
                },
              },
            },
          },
        },

        // Assinatura ausente ou inválida
        "401": {
          description: "Assinatura do webhook ausente ou inválida.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                missingSignature: {
                  summary: "Assinatura ausente",

                  value: {
                    error: {
                      code: "WEBHOOK_SIGNATURE_REQUIRED",
                      message: "Assinatura do webhook obrigatória.",
                    },
                  },
                },

                invalidSignature: {
                  summary: "Assinatura inválida",

                  value: {
                    error: {
                      code: "INVALID_WEBHOOK_SIGNATURE",
                      message: "Assinatura do webhook inválida.",
                    },
                  },
                },
              },
            },
          },
        },

        // Pagamento não encontrado
        "404": jsonResponse(
          "Pagamento associado ao evento não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PAYMENT_NOT_FOUND",
              message: "Pagamento não encontrado.",
            },
          },
        ),

        // Conflitos de estado ou idempotência
        "409": {
          description:
            "Transição de status inválida, conflito de estado " +
            "ou reutilização indevida do identificador do evento.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                invalidTransition: {
                  summary: "Transição de status inválida",

                  value: {
                    error: {
                      code: "INVALID_STATUS_TRANSITION",
                      message:
                        "Não é permitido alterar o pagamento " +
                        "de CANCELLED para APPROVED.",
                    },
                  },
                },

                eventConflict: {
                  summary: "Identificador de evento reutilizado",

                  value: {
                    error: {
                      code: "WEBHOOK_EVENT_CONFLICT",
                      message:
                        "O identificador do evento já foi utilizado " +
                        "com outros dados.",
                    },
                  },
                },

                statusConflict: {
                  summary: "Conflito de status",

                  value: {
                    error: {
                      code: "PAYMENT_STATUS_CONFLICT",
                      message:
                        "O pagamento não existe ou seu status " +
                        "foi alterado por outra operação.",
                    },
                  },
                },

                eventNotProcessed: {
                  summary: "Evento ainda não processado",

                  value: {
                    error: {
                      code: "WEBHOOK_NOT_PROCESSED",
                      message: "O evento ainda não foi processado.",
                    },
                  },
                },
              },
            },
          },
        },

        // Limite do corpo da requisição
        "413": jsonResponse(
          "Corpo da requisição excede o limite permitido.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "O corpo da requisição excede o limite permitido.",
            },
          },
        ),

        // Codificação não suportada
        "415": jsonResponse(
          "Codificação da requisição não suportada.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "UNSUPPORTED_ENCODING",
              message: "Codificação da requisição não suportada.",
            },
          },
        ),

        // Divergência de valor ou moeda
        "422": jsonResponse(
          "Dados do evento incompatíveis com o pagamento.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PAYMENT_DATA_MISMATCH",
              message: "Os dados do evento não correspondem ao pagamento.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },
};
