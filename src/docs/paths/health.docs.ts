// Documentação do endpoint de monitoramento da API
export const healthPaths = {
  "/api/v1/health": {
    get: {
      tags: ["Health"],

      summary: "Verificar disponibilidade da API",

      description:
        "Retorna informações sobre o funcionamento da InsightPay API.",

      operationId: "getHealth",

      responses: {
        "200": {
          description: "API disponível.",

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  status: {
                    type: "string",
                  },

                  service: {
                    type: "string",
                  },

                  timestamp: {
                    type: "string",
                    format: "date-time",
                  },

                  uptime: {
                    type: "number",
                    description: "Tempo de execução em segundos.",
                  },
                },
              },

              example: {
                status: "ok",
                service: "InsightPay API",
                timestamp: "2026-12-04T19:00:00.000Z",
                uptime: 120.5,
              },
            },
          },
        },

        "500": {
          $ref: "#/components/responses/InternalServerError",
        },
      },
    },
  },
};
