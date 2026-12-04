// Cria uma referência para um schema reutilizável
export const schemaRef = (name: string) => ({
  $ref: `#/components/schemas/${name}`,
});

// Cria uma referência para uma resposta HTTP reutilizável
export const responseRef = (name: string) => ({
  $ref: `#/components/responses/${name}`,
});

// Cria uma resposta HTTP com conteúdo JSON
export const jsonResponse = (
  description: string,
  schema: object,
  example?: object,
) => ({
  description,

  content: {
    "application/json": {
      schema,
      ...(example ? { example } : {}),
    },
  },
});

// Cria a estrutura de uma resposta paginada
export const paginatedSchema = (schemaName: string) => ({
  type: "object",

  required: ["data", "pagination"],

  properties: {
    data: {
      type: "array",
      items: schemaRef(schemaName),
    },

    pagination: schemaRef("Pagination"),
  },
});

// Cria um parâmetro obrigatório de identificação
export const idParameter = (description: string) => ({
  name: "id",

  in: "path",

  required: true,

  description,

  schema: {
    type: "string",
    format: "uuid",
  },
});

// Parâmetros compartilhados de paginação
export const paginationParameters = [
  {
    name: "page",
    in: "query",
    required: false,
    description: "Número da página.",

    schema: {
      type: "integer",
      minimum: 1,
      default: 1,
    },
  },

  {
    name: "limit",
    in: "query",
    required: false,
    description: "Quantidade de registros por página.",

    schema: {
      type: "integer",
      minimum: 1,
      maximum: 100,
      default: 20,
    },
  },
];
