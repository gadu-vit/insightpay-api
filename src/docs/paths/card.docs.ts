import {
  schemaRef,
  responseRef,
  jsonResponse,
  idParameter,
} from "../components/helpers";

// Identificadores ilustrativos
const customerId = "c68b9560-be6b-4d02-8c54-10914ce5d8cc";
const cardId = "38f86f5e-a0ff-4b02-9af2-0b5db0188240";

// Exemplo de cartão cadastrado
const cardExample = {
  id: cardId,
  customerId,
  cardholderName: "Lucas Almeida",
  brand: "visa",
  lastFourDigits: "4242",
  expirationMonth: 12,
  expirationYear: 2030,
  active: true,
  createdAt: "2026-12-04T12:00:00.000Z",
  updatedAt: "2026-12-04T12:00:00.000Z",
};

// Documentação dos endpoints de cartões
export const cardPaths = {
  "/api/v1/cards": {
    // Cadastro de cartão
    post: {
      tags: ["Cards"],

      summary: "Cadastrar cartão",

      description:
        "Cadastra um cartão associado a um cliente utilizando " +
        "uma referência simulada fornecida pelo gateway Juntos Se Faz. " +
        "A aplicação não recebe nem armazena o número completo " +
        "do cartão ou seu código de segurança (CVV). " +
        "A referência interna do gateway não é exposta na resposta. " +
        "Esta operação não realiza tokenização bancária real. Substitua customerId pelo id retornado no cadastro do cliente e copie o id do cartão da resposta 201.",

      operationId: "createCard",

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: schemaRef("CreateCard"),

            example: {
              customerId,
              cardholderName: "Lucas Almeida",
              brand: "visa",
              lastFourDigits: "4242",
              expirationMonth: 12,
              expirationYear: 2030,
            },
          },
        },
      },

      responses: {
        "201": jsonResponse(
          "Cartão cadastrado com sucesso.",
          schemaRef("SavedCard"),
          cardExample,
        ),

        "400": jsonResponse(
          "Dados do cartão inválidos.",
          schemaRef("ValidationError"),
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Dados inválidos.",
              details: [
                {
                  field: "expirationMonth",
                  message: "O cartão está vencido.",
                },
              ],
            },
          },
        ),

        "404": jsonResponse(
          "Cliente não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "CUSTOMER_NOT_FOUND",
              message: "Cliente não encontrado.",
            },
          },
        ),

        "409": responseRef("Conflict"),

        "413": jsonResponse(
          "Corpo da requisição excede o limite permitido.",
          schemaRef("ErrorResponse"),
        ),

        "415": jsonResponse(
          "Codificação da requisição não suportada.",
          schemaRef("ErrorResponse"),
        ),

        "500": responseRef("InternalServerError"),

        "502": responseRef("BadGateway"),

        "504": responseRef("GatewayTimeout"),
      },
    },
  },

  "/api/v1/customers/{id}/cards": {
    // Listagem de cartões ativos do cliente
    get: {
      tags: ["Cards"],

      summary: "Listar cartões do cliente",

      description:
        "Retorna os cartões ativos associados ao cliente informado. " +
        "Cartões desativados não são incluídos na listagem. " +
        "Caso o cliente não possua cartões ativos, " +
        "retorna uma lista vazia.",

      operationId: "listCustomerCards",

      parameters: [idParameter("ID retornado por POST /api/v1/customers.")],

      responses: {
        "200": jsonResponse(
          "Cartões consultados com sucesso.",
          {
            type: "array",
            items: schemaRef("SavedCard"),
          },
          [cardExample],
        ),

        "400": responseRef("BadRequest"),

        "404": jsonResponse(
          "Cliente não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "CUSTOMER_NOT_FOUND",
              message: "Cliente não encontrado.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },

  "/api/v1/cards/{id}/deactivate": {
    // Desativação lógica do cartão
    patch: {
      tags: ["Cards"],

      summary: "Desativar cartão",

      description:
        "Desativa um cartão salvo no banco de dados local, " +
        "impedindo sua utilização em novos pagamentos. " +
        "O registro é preservado para manter a integridade " +
        "do histórico de pagamentos. " +
        "Caso o cartão já esteja desativado, " +
        "retorna seu estado atual sem realizar nova alteração.",

      operationId: "deactivateCard",

      parameters: [idParameter("ID retornado por POST /api/v1/cards.")],

      responses: {
        "200": jsonResponse(
          "Cartão desativado com sucesso.",
          schemaRef("SavedCard"),
          {
            ...cardExample,
            active: false,
            updatedAt: "2026-12-04T13:00:00.000Z",
          },
        ),

        "400": responseRef("BadRequest"),

        "404": jsonResponse(
          "Cartão não encontrado.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "CARD_NOT_FOUND",
              message: "Cartão não encontrado.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },
};
