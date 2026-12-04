// Respostas HTTP compartilhadas entre os endpoints
export const responses = {
  // Erro de validação dos dados recebidos
  BadRequest: {
    description: "Dados ou parâmetros da requisição inválidos.",

    content: {
      "application/json": {
        schema: {
          anyOf: [
            {
              $ref: "#/components/schemas/ValidationError",
            },
            {
              $ref: "#/components/schemas/ErrorResponse",
            },
          ],
        },
      },
    },
  },

  // Requisição sem autenticação ou assinatura válida
  Unauthorized: {
    description: "Credenciais ou assinatura inválidas.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Recurso não encontrado
  NotFound: {
    description: "Recurso não encontrado.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Conflito com o estado atual do recurso
  Conflict: {
    description: "Conflito de dados, idempotência ou status.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Dados válidos, mas incompatíveis com as regras de negócio
  UnprocessableEntity: {
    description: "Operação incompatível com as regras de negócio.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Falha interna da aplicação
  InternalServerError: {
    description: "Erro interno do servidor.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Falha na comunicação com o gateway
  BadGateway: {
    description: "Erro na comunicação com o gateway de pagamentos.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },

  // Tempo limite de comunicação excedido
  GatewayTimeout: {
    description: "Tempo limite de comunicação com o gateway excedido.",

    content: {
      "application/json": {
        schema: {
          $ref: "#/components/schemas/ErrorResponse",
        },
      },
    },
  },
};
