import { schemaRef, responseRef, jsonResponse } from "../components/helpers";

// Identificadores ilustrativos
const paymentId = "c2f545d6-3e34-419e-95dc-5994f50b69f7";
const gatewayId = "payments_demo_pix";
const eventId = "e6147f3c-4d58-411a-a84a-c1e78b27d5d5";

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
  eventId: "5189de09-135e-4e1a-9e7d-40eb8679d69b",
  event: "payment.declined",

  data: {
    ...approvedExample.data,
    status: "declined",
  },
};

// Exemplo de evento de cancelamento
const cancelledExample = {
  ...approvedExample,
  eventId: "7bd47241-6f5d-44da-97ad-0c3748be8061",
  event: "payment.cancelled",

  data: {
    ...approvedExample.data,
    status: "cancelled",
  },
};

// Exemplo de evento de expiração
const expiredExample = {
  ...approvedExample,
  eventId: "de1502cc-57ad-49e1-9a32-956c0bb30973",
  event: "payment.expired",

  data: {
    ...approvedExample.data,
    status: "expired",
  },
};

// Exemplo de evento de estorno
const refundedExample = {
  ...approvedExample,
  eventId: "e46e537b-6323-4f7e-ae11-c96fad80c16d",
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
        "npm run webhook:simulate -- <paymentId> <action>. Use o ID interno retornado na criação do pagamento. Para envio manual, substitua gatewayId pelo gatewayId real, amount pelo amountInCents do pagamento, gere um eventId inédito e timestamp atual e assine exatamente o JSON enviado. Não compartilhe o WEBHOOK_SECRET.",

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
