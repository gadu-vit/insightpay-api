import {
  schemaRef,
  responseRef,
  jsonResponse,
  paginatedSchema,
  idParameter,
  paginationParameters,
} from "../components/helpers";

// Exemplo reutilizável de produto digital
const productExample = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Curso de Desenvolvimento Web",
  description: "Curso de desenvolvimento de aplicações web.",
  priceInCents: 9990,
  active: true,
  createdAt: "2026-12-03T18:00:00.000Z",
  updatedAt: "2026-12-03T18:00:00.000Z",
};

// Documentação dos endpoints de produtos
export const productPaths = {
  "/api/v1/products": {
    // Listagem de produtos ativos
    get: {
      tags: ["Products"],

      summary: "Listar produtos",

      description:
        "Retorna os produtos ativos do catálogo digital. " +
        "Permite realizar buscas, filtrar por preço, " +
        "ordenar resultados e utilizar paginação. " +
        "Todos os valores monetários são expressos em centavos.",

      operationId: "listProducts",

      parameters: [
        // Parâmetros compartilhados de paginação
        ...paginationParameters,

        // Busca pelo nome do produto
        {
          name: "search",
          in: "query",
          required: false,

          description: "Busca parcial pelo nome do produto. Exemplo: Python.",

          schema: {
            type: "string",
            minLength: 1,
            maxLength: 120,
          },
        },

        // Filtro de preço mínimo
        {
          name: "minPrice",
          in: "query",
          required: false,

          description: "Preço mínimo em centavos. Exemplo: 5000.",

          schema: {
            type: "integer",
            minimum: 0,
            maximum: 2147483647,
          },
        },

        // Filtro de preço máximo
        {
          name: "maxPrice",
          in: "query",
          required: false,

          description:
            "Preço máximo em centavos. Exemplo: 15000. " +
            "Deve ser maior ou igual ao preço mínimo.",

          schema: {
            type: "integer",
            minimum: 0,
            maximum: 2147483647,
          },
        },

        // Campo utilizado para ordenação
        {
          name: "sortBy",

          in: "query",

          required: false,

          description: "Campo utilizado para ordenar os produtos.",

          schema: {
            type: "string",

            enum: ["name", "priceInCents", "createdAt"],

            default: "name",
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

            default: "asc",
          },
        },
      ],

      responses: {
        "200": jsonResponse(
          "Produtos consultados com sucesso.",
          paginatedSchema("Product"),
          {
            data: [productExample],

            pagination: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
            },
          },
        ),

        "400": jsonResponse(
          "Parâmetros de consulta inválidos.",
          schemaRef("ValidationError"),
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Dados inválidos.",
              details: [
                {
                  field: "maxPrice",
                  message:
                    "O preço máximo não pode ser menor que o preço mínimo.",
                },
              ],
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },

  "/api/v1/products/{id}": {
    // Consulta individual de produto
    get: {
      tags: ["Products"],

      summary: "Consultar produto por ID",

      description:
        "Retorna os dados de um produto ativo. " +
        "Produtos inativos não são disponibilizados.",

      operationId: "getProductById",

      parameters: [idParameter("ID de um produto ativo retornado por GET /api/v1/products.")],

      responses: {
        "200": jsonResponse(
          "Produto encontrado.",
          schemaRef("Product"),
          productExample,
        ),

        "400": responseRef("BadRequest"),

        "404": jsonResponse(
          "Produto não encontrado ou indisponível.",
          schemaRef("ErrorResponse"),
          {
            error: {
              code: "PRODUCT_NOT_FOUND",
              message: "Produto não encontrado ou indisponível.",
            },
          },
        ),

        "500": responseRef("InternalServerError"),
      },
    },
  },
};
