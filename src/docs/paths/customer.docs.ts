import {
  schemaRef,
  responseRef,
  jsonResponse,
  paginatedSchema,
  idParameter,
  paginationParameters,
} from "../components/helpers";

// Exemplo reutilizável de cliente cadastrado
const customerExample = {
  id: "6ae69a02-e189-446f-8c48-ad938409a210",
  name: "Mariana Silva",
  email: "mariana@example.com",
  createdAt: "2026-12-03T18:00:00.000Z",
  updatedAt: "2026-12-03T18:00:00.000Z",
};

// Documentação dos endpoints de clientes
export const customerPaths = {
  "/api/v1/customers": {
    // Cadastro de clientes
    post: {
      tags: ["Customers"],

      summary: "Cadastrar cliente",

      description:
        "Registra um novo cliente. O endereço de e-mail " +
        "deve ser válido e único no sistema.",

      operationId: "createCustomer",

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: schemaRef("CreateCustomer"),

            example: {
              name: "João Silva",
              email: "joao@example.com",
            },
          },
        },
      },

      responses: {
        "201": {
          ...jsonResponse(
            "Cliente cadastrado com sucesso.",
            schemaRef("Customer"),
            {
              ...customerExample,
              name: "João Silva",
              email: "joao@example.com",
            },
          ),

          headers: {
            Location: {
              description: "Endereço do recurso criado.",

              schema: {
                type: "string",
                example:
                  "/api/v1/customers/6ae69a02-e189-446f-8c48-ad938409a210",
              },
            },
          },
        },

        "400": responseRef("BadRequest"),

        "409": jsonResponse(
          "Já existe um cliente com este e-mail.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "CUSTOMER_ALREADY_EXISTS",
              message: "Já existe um cliente com este e-mail.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },

    // Listagem de clientes
    get: {
      tags: ["Customers"],

      summary: "Listar clientes",

      description:
        "Retorna os clientes cadastrados com paginação, " +
        "ordenados pela data de cadastro mais recente.",

      operationId: "listCustomers",

      parameters: paginationParameters,

      responses: {
        "200": jsonResponse(
          "Clientes consultados com sucesso.",
          paginatedSchema("Customer"),
          {
            data: [customerExample],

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

  "/api/v1/customers/{id}": {
    // Consulta individual de cliente
    get: {
      tags: ["Customers"],

      summary: "Consultar cliente por ID",

      description: "Retorna os dados de um cliente cadastrado.",

      operationId: "getCustomerById",

      parameters: [idParameter("Identificador único do cliente.")],

      responses: {
        "200": jsonResponse(
          "Cliente encontrado.",
          schemaRef("Customer"),
          customerExample,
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
};
