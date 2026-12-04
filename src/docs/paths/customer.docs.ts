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
  id: "c68b9560-be6b-4d02-8c54-10914ce5d8cc",
  name: "Lucas Almeida",
  email: "lucas.almeida@example.com",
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
        "deve ser válido e único no sistema. Use um e-mail novo a cada cadastro e copie o campo id da resposta 201.",

      operationId: "createCustomer",

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: schemaRef("CreateCustomer"),

            example: {
              name: "Lucas Almeida",
              email: "lucas.almeida@example.com",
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
              name: "Lucas Almeida",
              email: "lucas.almeida@example.com",
            },
          ),

          headers: {
            Location: {
              description: "Endereço do recurso criado.",

              schema: {
                type: "string",
                example:
                  "/api/v1/customers/c68b9560-be6b-4d02-8c54-10914ce5d8cc",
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

      parameters: [idParameter("ID retornado por POST /api/v1/customers.")],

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
