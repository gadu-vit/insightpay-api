export const schemas = {
  // Métodos de pagamento disponíveis
  PaymentMethod: {
    type: "string",

    enum: ["PIX", "CREDIT_CARD", "BOLETO"],

    example: "PIX",
  },

  // Status possíveis de um pagamento
  PaymentStatus: {
    type: "string",

    enum: [
      "CREATED",
      "PENDING",
      "APPROVED",
      "DECLINED",
      "CANCELLED",
      "EXPIRED",
      "REFUNDED",
      "UNKNOWN",
      "FAILED",
    ],

    example: "PENDING",
  },

  // Estrutura padrão das respostas de erro
  ErrorResponse: {
    type: "object",

    properties: {
      error: {
        type: "object",

        properties: {
          code: {
            type: "string",
            example: "PAYMENT_NOT_FOUND",
          },

          message: {
            type: "string",
            example: "Pagamento não encontrado.",
          },
        },

        required: ["code", "message"],
      },
    },

    required: ["error"],
  },

  // Estrutura dos erros de validação
  ValidationError: {
    type: "object",

    properties: {
      error: {
        type: "object",

        properties: {
          code: {
            type: "string",
            example: "VALIDATION_ERROR",
          },

          message: {
            type: "string",
            example: "Dados inválidos.",
          },

          details: {
            type: "array",

            items: {
              type: "object",

              properties: {
                field: {
                  type: "string",
                  example: "email",
                },

                message: {
                  type: "string",
                  example: "Informe um e-mail válido.",
                },
              },
            },
          },
        },
      },
    },
  },

  // Informações de paginação
  Pagination: {
    type: "object",

    properties: {
      page: {
        type: "integer",
        example: 1,
      },

      limit: {
        type: "integer",
        example: 20,
      },

      total: {
        type: "integer",
        example: 15,
      },

      totalPages: {
        type: "integer",
        example: 1,
      },
    },
  },

  // Dados necessários para cadastrar um cliente
  CreateCustomer: {
    type: "object",

    additionalProperties: false,

    required: ["name", "email"],

    properties: {
      name: {
        type: "string",
        minLength: 3,
        maxLength: 120,
        example: "Lucas Almeida",
      },

      email: {
        type: "string",
        format: "email",
        maxLength: 254,
        example: "lucas.almeida@example.com",
      },
    },
  },

  // Dados de um cliente cadastrado
  Customer: {
    type: "object",

    properties: {
      id: {
        type: "string",
        format: "uuid",
        example: "c68b9560-be6b-4d02-8c54-10914ce5d8cc",
      },

      name: {
        type: "string",
        example: "Lucas Almeida",
      },

      email: {
        type: "string",
        format: "email",
        example: "lucas.almeida@example.com",
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Dados de um produto digital
  Product: {
    type: "object",

    properties: {
      id: {
        type: "string",
        format: "uuid",
        example: "10000000-0000-4000-8000-000000000001",
      },

      name: {
        type: "string",
        example: "Curso de Desenvolvimento Web",
      },

      description: {
        type: "string",
        nullable: true,
      },

      priceInCents: {
        type: "integer",
        example: 9990,
        description: "Preço do produto em centavos.",
      },

      active: {
        type: "boolean",
        example: true,
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Dados necessários para criar um pagamento
  CreatePayment: {
    type: "object",

    additionalProperties: false,

    required: ["customerId", "productId", "method"],

    properties: {
      customerId: {
        type: "string",
        format: "uuid",
        example: "c68b9560-be6b-4d02-8c54-10914ce5d8cc",
      },

      productId: {
        type: "string",
        format: "uuid",
        example: "10000000-0000-4000-8000-000000000001",
      },

      method: {
        $ref: "#/components/schemas/PaymentMethod",
      },

      savedPaymentMethodId: {
        type: "string",
        format: "uuid",
        description:
          "Obrigatório para CREDIT_CARD e não permitido para PIX ou BOLETO.",
      },
    },
  },

  // Dados de um pagamento registrado
  Payment: {
    type: "object",

    properties: {
      id: {
        type: "string",
        format: "uuid",
      },

      customerId: {
        type: "string",
        format: "uuid",
      },

      productId: {
        type: "string",
        format: "uuid",
      },

      gatewayId: {
        type: "string",
        nullable: true,
        example: "payments_demo_pix",
      },

      idempotencyKey: {
        type: "string",
        example: "insightpay-compra-001",
      },

      method: {
        $ref: "#/components/schemas/PaymentMethod",
      },

      status: {
        $ref: "#/components/schemas/PaymentStatus",
      },

      amountInCents: {
        type: "integer",
        example: 9990,
      },

      currency: {
        type: "string",
        example: "BRL",
      },

      pixCode: {
        type: "string",
        nullable: true,
        example: "SIMULATED_PIX_NOT_PAYABLE_payments_123",
      },

      paymentUrl: {
        type: "string",
        nullable: true,
      },

      failureReason: {
        type: "string",
        nullable: true,
      },

      savedPaymentMethodId: {
        type: "string",
        format: "uuid",
        nullable: true,
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Resposta da criação ou reutilização de um pagamento
  PaymentCreationResponse: {
    type: "object",

    properties: {
      payment: {
        $ref: "#/components/schemas/Payment",
      },

      reused: {
        type: "boolean",
        example: false,
        description:
          "Indica se um pagamento existente foi reutilizado por idempotência.",
      },
    },
  },

  // Registro individual de alteração de status
  PaymentHistory: {
    type: "object",

    properties: {
      id: {
        type: "string",
        format: "uuid",
      },

      paymentId: {
        type: "string",
        format: "uuid",
      },

      previousStatus: {
        type: "string",
        nullable: true,
        example: "PENDING",
      },

      newStatus: {
        $ref: "#/components/schemas/PaymentStatus",
      },

      source: {
        type: "string",

        enum: ["API", "GATEWAY", "WEBHOOK", "SYSTEM"],

        example: "WEBHOOK",
      },

      description: {
        type: "string",
        nullable: true,
        example: "Evento recebido: payment.approved",
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Resposta da consulta ao histórico completo
  PaymentHistoryResponse: {
    type: "object",

    properties: {
      paymentId: {
        type: "string",
        format: "uuid",
      },

      currentStatus: {
        $ref: "#/components/schemas/PaymentStatus",
      },

      history: {
        type: "array",

        items: {
          $ref: "#/components/schemas/PaymentHistory",
        },
      },
    },
  },

  // Dados necessários para cadastrar um cartão simulado
  CreateCard: {
    type: "object",

    additionalProperties: false,

    required: [
      "customerId",
      "cardholderName",
      "brand",
      "lastFourDigits",
      "expirationMonth",
      "expirationYear",
    ],

    properties: {
      customerId: {
        type: "string",
        format: "uuid",
      },

      cardholderName: {
        type: "string",
        minLength: 3,
        maxLength: 120,
        example: "Lucas Almeida",
      },

      brand: {
        type: "string",

        enum: ["visa", "mastercard", "elo", "amex", "hipercard"],

        example: "visa",
      },

      lastFourDigits: {
        type: "string",
        pattern: "^[0-9]{4}$",
        example: "4242",
      },

      expirationMonth: {
        type: "integer",
        minimum: 1,
        maximum: 12,
        example: 12,
      },

      expirationYear: {
        type: "integer",
        example: 2030,
        description: "Ano de validade do cartão.",
      },
    },
  },

  // Dados públicos de um cartão salvo
  SavedCard: {
    type: "object",

    properties: {
      id: {
        type: "string",
        format: "uuid",
      },

      customerId: {
        type: "string",
        format: "uuid",
      },

      cardholderName: {
        type: "string",
        nullable: true,
        example: "Lucas Almeida",
      },

      brand: {
        type: "string",
        example: "visa",
      },

      lastFourDigits: {
        type: "string",
        example: "4242",
      },

      expirationMonth: {
        type: "integer",
        example: 12,
      },

      expirationYear: {
        type: "integer",
        example: 2030,
      },

      active: {
        type: "boolean",
        example: true,
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Estrutura de uma notificação de pagamento
  WebhookEvent: {
    type: "object",

    additionalProperties: false,

    required: ["eventId", "event", "data", "timestamp"],

    properties: {
      eventId: {
        type: "string",
        minLength: 1,
        maxLength: 128,
        example: "evt_123456",
      },

      event: {
        type: "string",

        enum: [
          "payment.approved",
          "payment.declined",
          "payment.cancelled",
          "payment.expired",
          "payment.refunded",
        ],
      },

      data: {
        type: "object",

        additionalProperties: false,

        required: ["gatewayId", "status", "amount", "currency"],

        properties: {
          gatewayId: {
            type: "string",
            minLength: 1,
            maxLength: 128,
            example: "payments_123456",
          },

          status: {
            type: "string",

            enum: ["approved", "declined", "cancelled", "expired", "refunded"],
          },

          amount: {
            type: "integer",
            minimum: 1,
            maximum: 2147483647,
            example: 9990,
            description: "Valor em centavos.",
          },

          currency: {
            type: "string",
            enum: ["BRL"],
            example: "BRL",
          },
        },
      },

      timestamp: {
        type: "string",
        format: "date-time",
      },
    },
  },

  // Confirmação do processamento de um webhook
  WebhookResponse: {
    type: "object",

    properties: {
      received: {
        type: "boolean",
        example: true,
      },

      duplicate: {
        type: "boolean",
        example: false,
      },

      eventId: {
        type: "string",
        example: "evt_123456",
      },

      paymentId: {
        type: "string",
        format: "uuid",
        nullable: true,
      },

      status: {
        $ref: "#/components/schemas/PaymentStatus",
      },
    },
  },

  // Pagamento com informações resumidas do cliente e produto
  PaymentListItem: {
    allOf: [
      {
        $ref: "#/components/schemas/Payment",
      },

      {
        type: "object",

        properties: {
          customer: {
            type: "object",

            properties: {
              id: {
                type: "string",
                format: "uuid",
              },

              name: {
                type: "string",
                example: "Lucas Almeida",
              },
            },
          },

          product: {
            type: "object",

            properties: {
              id: {
                type: "string",
                format: "uuid",
              },

              name: {
                type: "string",
                example: "Curso de Desenvolvimento Web",
              },
            },
          },
        },
      },
    ],
  },
};
