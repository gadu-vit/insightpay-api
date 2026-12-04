import {
  schemaRef,
  responseRef,
  jsonResponse,
  paginatedSchema,
  idParameter,
  paginationParameters,
} from "../components/helpers";

// Identificadores ilustrativos utilizados na documentação
const customerId = "6ae69a02-e189-446f-8c48-ad938409a210";
const productId = "10000000-0000-4000-8000-000000000001";
const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";
const cardId = "5b396e91-12b3-4437-9390-e2cff2c008ad";

// Exemplo reutilizável de pagamento PIX
const paymentExample = {
  id: paymentId,
  customerId,
  productId,
  gatewayId: "payments_a8683418f72c6db7",
  idempotencyKey: "swagger-pix-001",
  method: "PIX",
  status: "PENDING",
  amountInCents: 9990,
  currency: "BRL",
  pixCode: "SIMULATED_PIX_NOT_PAYABLE_payments_a8683418f72c6db7",
  paymentUrl: null,
  failureReason: null,
  savedPaymentMethodId: null,
  createdAt: "2026-12-03T22:08:13.458Z",
  updatedAt: "2026-12-03T22:08:14.046Z",
};

// Exemplo de pagamento via boleto
const boletoExample = {
  ...paymentExample,
  id: "66f4b196-130c-48d2-baf0-352f89337ba5",
  gatewayId: "payments_6d29f5d4227e7654",
  idempotencyKey: "swagger-boleto-001",
  method: "BOLETO",
  pixCode: null,
};

// Exemplo de pagamento via cartão de crédito
const creditCardExample = {
  ...paymentExample,
  id: "abbbfc8a-60a7-4f06-b6c6-7b02919f3b0e",
  gatewayId: "payments_db170dffe6497020",
  idempotencyKey: "swagger-card-001",
  method: "CREDIT_CARD",
  pixCode: null,
  savedPaymentMethodId: cardId,
};

// Header retornado na criação ou reutilização de pagamentos
const locationHeader = {
  Location: {
    description: "Endereço do recurso de pagamento.",
    schema: {
      type: "string",
      example: `/api/v1/payments/${paymentId}`,
    },
  },
};

// Documentação dos endpoints de pagamentos
export const paymentPaths = {
  "/api/v1/payments": {
    // ==========================================
    // POST: Criação de pagamentos
    // ==========================================
    post: {
      tags: ["Payments"],

      summary: "Criar pagamento",

      description:
        "Cria um pagamento para um produto digital utilizando " +
        "PIX, boleto ou cartão de crédito. " +
        "O valor é obtido diretamente do catálogo de produtos. " +
        "Pagamentos com cartão exigem um cartão salvo, ativo, " +
        "não vencido e pertencente ao cliente. " +
        "A integração utiliza o ambiente simulado do gateway " +
        "Juntos Se Faz, sem movimentação financeira real. " +
        "Os identificadores dos exemplos devem ser substituídos " +
        "pelos identificadores existentes no banco de dados.",

      operationId: "createPayment",

      // Header obrigatório para garantir idempotência
      parameters: [
        {
          name: "Idempotency-Key",
          in: "header",
          required: true,

          description:
            "Chave única da operação, entre 8 e 128 caracteres. " +
            "Reutilize a mesma chave para repetir uma compra " +
            "sem criar outro pagamento. " +
            "Utilize uma nova chave para uma nova compra.",

          schema: {
            type: "string",
            minLength: 8,
            maxLength: 128,
          },

          example: "swagger-compra-001",
        },
      ],

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: schemaRef("CreatePayment"),

            // Exemplos selecionáveis no Swagger
            examples: {
              pix: {
                summary: "Pagamento via PIX",

                value: {
                  customerId,
                  productId,
                  method: "PIX",
                },
              },

              boleto: {
                summary: "Pagamento via boleto",

                value: {
                  customerId,
                  productId,
                  method: "BOLETO",
                },
              },

              creditCard: {
                summary: "Pagamento via cartão de crédito",

                value: {
                  customerId,
                  productId,
                  method: "CREDIT_CARD",
                  savedPaymentMethodId: cardId,
                },
              },
            },
          },
        },
      },

      responses: {
        // Pagamento reutilizado por idempotência
        "200": {
          ...jsonResponse(
            "Pagamento existente reutilizado.",
            schemaRef("PaymentCreationResponse"),
            {
              payment: paymentExample,
              reused: true,
            },
          ),

          headers: locationHeader,
        },

        // Novo pagamento registrado
        "201": {
          description:
            "Pagamento registrado com sucesso. " +
            "Consulte o campo status para verificar sua situação.",

          headers: locationHeader,

          content: {
            "application/json": {
              schema: schemaRef("PaymentCreationResponse"),

              examples: {
                pix: {
                  summary: "Pagamento PIX criado",

                  value: {
                    payment: paymentExample,
                    reused: false,
                  },
                },

                boleto: {
                  summary: "Pagamento boleto criado",

                  value: {
                    payment: boletoExample,
                    reused: false,
                  },
                },

                creditCard: {
                  summary: "Pagamento cartão criado",

                  value: {
                    payment: creditCardExample,
                    reused: false,
                  },
                },
              },
            },
          },
        },

        // Dados inválidos
        "400": {
          description:
            "Dados inválidos, chave de idempotência ausente " +
            "ou método de pagamento incompatível com os dados enviados.",

          content: {
            "application/json": {
              schema: {
                oneOf: [
                  schemaRef("ValidationError"),
                  schemaRef("ErrorResponse"),
                ],
              },

              examples: {
                missingCard: {
                  summary: "Cartão obrigatório não informado",

                  value: {
                    error: {
                      code: "VALIDATION_ERROR",
                      message: "Dados inválidos.",
                      details: [
                        {
                          field: "savedPaymentMethodId",
                          message:
                            "Selecione um cartão para realizar o pagamento.",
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

        // Recursos não encontrados
        "404": {
          description: "Cliente, produto ou cartão não encontrado.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                customerNotFound: {
                  summary: "Cliente não encontrado",

                  value: {
                    error: {
                      code: "CUSTOMER_NOT_FOUND",
                      message: "Cliente não encontrado.",
                    },
                  },
                },

                productNotFound: {
                  summary: "Produto indisponível",

                  value: {
                    error: {
                      code: "PRODUCT_NOT_FOUND",
                      message: "Produto não encontrado ou indisponível.",
                    },
                  },
                },

                cardNotFound: {
                  summary: "Cartão não encontrado",

                  value: {
                    error: {
                      code: "CARD_NOT_FOUND",
                      message: "Cartão não encontrado para este cliente.",
                    },
                  },
                },
              },
            },
          },
        },

        // Conflitos de idempotência ou estado
        "409": {
          description:
            "Chave de idempotência utilizada em outra compra " +
            "ou conflito no estado do pagamento.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                idempotencyConflict: {
                  summary: "Conflito de idempotência",

                  value: {
                    error: {
                      code: "IDEMPOTENCY_CONFLICT",
                      message: "Esta chave já foi utilizada em outra compra.",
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
              },
            },
          },
        },

        // Corpo da requisição excede o limite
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

        // Regras de negócio não atendidas
        "422": {
          description: "Operação incompatível com as regras de negócio.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                inactiveCard: {
                  summary: "Cartão desativado",

                  value: {
                    error: {
                      code: "CARD_INACTIVE",
                      message: "O cartão está desativado.",
                    },
                  },
                },

                expiredCard: {
                  summary: "Cartão vencido",

                  value: {
                    error: {
                      code: "CARD_EXPIRED",
                      message: "O cartão está vencido.",
                    },
                  },
                },

                invalidPrice: {
                  summary: "Preço inválido",

                  value: {
                    error: {
                      code: "INVALID_PRODUCT_PRICE",
                      message: "O produto possui um preço inválido.",
                    },
                  },
                },
              },
            },
          },
        },

        // Erro interno da aplicação
        "500": responseRef("InternalServerError"),

        // Falhas de comunicação com o gateway
        "502": {
          description:
            "Não foi possível confirmar a criação ou o status " +
            "do pagamento no gateway.",

          content: {
            "application/json": {
              schema: schemaRef("ErrorResponse"),

              examples: {
                gatewayError: {
                  summary: "Falha de comunicação",

                  value: {
                    error: {
                      code: "GATEWAY_ERROR",
                      message:
                        "Não foi possível confirmar a criação do pagamento.",
                    },
                  },
                },

                invalidResponse: {
                  summary: "Resposta inválida do gateway",

                  value: {
                    error: {
                      code: "INVALID_GATEWAY_RESPONSE",
                      message: "Resposta inválida do gateway.",
                    },
                  },
                },
              },
            },
          },
        },

        // Tempo limite de comunicação excedido
        "504": jsonResponse(
          "Tempo limite de comunicação com o gateway excedido.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "GATEWAY_TIMEOUT",
              message: "Não foi possível confirmar a criação do pagamento.",
            },
          },
        ),
      },
    },

    // ==========================================
    // GET: Listagem de pagamentos
    // ==========================================
    get: {
      tags: ["Payments"],

      summary: "Listar pagamentos",

      description:
        "Retorna os pagamentos registrados no banco de dados. " +
        "Permite combinar filtros por cliente, produto, método, " +
        "status e período de criação, além de paginação e ordenação. " +
        "Deixe os filtros opcionais vazios quando não desejar utilizá-los.",

      operationId: "listPayments",

      parameters: [
        // Parâmetros compartilhados de paginação
        ...paginationParameters,

        // Filtro por cliente
        {
          name: "customerId",
          in: "query",
          required: false,

          description: "Identificador do cliente.",

          schema: {
            type: "string",
            format: "uuid",
          },
        },

        // Filtro por produto
        {
          name: "productId",
          in: "query",
          required: false,

          description: "Identificador do produto.",

          schema: {
            type: "string",
            format: "uuid",
          },
        },

        // Filtro por método de pagamento
        {
          name: "method",
          in: "query",
          required: false,

          description: "Método de pagamento.",

          schema: {
            type: "string",
            enum: ["PIX", "CREDIT_CARD", "BOLETO"],
          },
        },

        // Filtro por status
        {
          name: "status",
          in: "query",
          required: false,

          description: "Status atual do pagamento.",

          schema: {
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
          },
        },

        // Data inicial
        {
          name: "startDate",
          in: "query",
          required: false,

          description:
            "Data inicial de criação, inclusive, em formato ISO 8601 UTC. " +
            "Exemplo: 2026-12-03T00:00:00Z.",

          schema: {
            type: "string",
            format: "date-time",
          },
        },

        // Data final
        {
          name: "endDate",
          in: "query",
          required: false,

          description:
            "Data final de criação, inclusive, em formato ISO 8601 UTC. " +
            "Deve ser maior ou igual à data inicial. " +
            "Exemplo: 2026-12-05T00:00:00Z.",

          schema: {
            type: "string",
            format: "date-time",
          },
        },

        // Campo utilizado para ordenação
        {
          name: "sortBy",
          in: "query",
          required: false,

          description: "Campo utilizado para ordenar pagamentos.",

          schema: {
            type: "string",

            enum: ["createdAt", "updatedAt", "amountInCents"],

            default: "createdAt",
          },
        },

        // Direção da ordenação
        {
          name: "order",
          in: "query",
          required: false,

          description: "Ordenação crescente (asc) ou decrescente (desc).",

          schema: {
            type: "string",
            enum: ["asc", "desc"],
            default: "desc",
          },
        },
      ],

      responses: {
        "200": jsonResponse(
          "Pagamentos consultados com sucesso.",
          paginatedSchema("PaymentListItem"),
          {
            data: [
              {
                ...paymentExample,

                customer: {
                  id: customerId,
                  name: "Mariana Silva",
                },

                product: {
                  id: productId,
                  name: "Curso de Desenvolvimento Web",
                },
              },
            ],

            pagination: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
            },
          },
        ),

        "400": responseRef("BadRequest"),

        "500": responseRef("InternalServerError"),
      },
    },
  },

  // ==========================================
  // GET: Consulta individual de pagamento
  // ==========================================
  "/api/v1/payments/{id}": {
    get: {
      tags: ["Payments"],

      summary: "Consultar pagamento por ID",

      description:
        "Retorna os dados e o status atual de um pagamento " +
        "persistido no banco de dados local. " +
        "Utiliza o identificador interno do pagamento, " +
        "e não o identificador do gateway.",

      operationId: "getPaymentById",

      parameters: [idParameter("Identificador interno do pagamento.")],

      responses: {
        "200": jsonResponse(
          "Pagamento encontrado.",
          schemaRef("Payment"),
          paymentExample,
        ),

        "400": responseRef("BadRequest"),

        "404": jsonResponse(
          "Pagamento não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PAYMENT_NOT_FOUND",
              message: "Pagamento não encontrado.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },

  // ==========================================
  // GET: Histórico de alterações de pagamento
  // ==========================================
  "/api/v1/payments/{id}/history": {
    get: {
      tags: ["Payments"],

      summary: "Consultar histórico do pagamento",

      description:
        "Retorna o histórico cronológico das alterações de status " +
        "de um pagamento, incluindo o status anterior, o novo status, " +
        "a origem da alteração e a data de registro.",

      operationId: "getPaymentHistory",

      parameters: [idParameter("Identificador interno do pagamento.")],

      responses: {
        "200": jsonResponse(
          "Histórico consultado com sucesso.",
          schemaRef("PaymentHistoryResponse"),
          {
            paymentId,

            currentStatus: "REFUNDED",

            history: [
              {
                id: "1562ab65-d6f7-457f-8b7e-9bc89b5199e6",
                paymentId,
                previousStatus: null,
                newStatus: "CREATED",
                source: "API",
                description: "Pagamento registrado.",
                createdAt: "2026-12-03T22:08:13.458Z",
              },

              {
                id: "27e169f7-7950-44ec-b652-5912899b61c8",
                paymentId,
                previousStatus: "CREATED",
                newStatus: "PENDING",
                source: "GATEWAY",
                description: null,
                createdAt: "2026-12-03T22:08:14.046Z",
              },

              {
                id: "ef715143-b9a0-43ed-b7fa-faede6bf7f82",
                paymentId,
                previousStatus: "PENDING",
                newStatus: "APPROVED",
                source: "WEBHOOK",
                description: "Evento recebido: payment.approved",
                createdAt: "2026-12-04T18:41:34.402Z",
              },

              {
                id: "eac19745-7ede-41a1-a981-aefa995c5ecf",
                paymentId,
                previousStatus: "APPROVED",
                newStatus: "REFUNDED",
                source: "WEBHOOK",
                description: "Evento recebido: payment.refunded",
                createdAt: "2026-12-04T18:42:05.811Z",
              },
            ],
          },
        ),

        "400": responseRef("BadRequest"),

        "404": jsonResponse(
          "Pagamento não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PAYMENT_NOT_FOUND",
              message: "Pagamento não encontrado.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },
};
