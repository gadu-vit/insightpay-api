// Documentação do endpoint de comunicação com o gateway
export const gatewayPaths = {
  "/api/v1/gateway/status": {
    get: {
      tags: ["Gateway"],

      summary: "Verificar disponibilidade do gateway",

      description:
        "Consulta a disponibilidade do gateway Juntos Se Faz " +
        "utilizando as credenciais configuradas no servidor.",

      operationId: "getGatewayStatus",

      responses: {
        "200": {
          description: "Gateway respondeu à consulta.",

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  gateway: {
                    type: "string",
                  },

                  data: {
                    type: "object",

                    additionalProperties: true,

                    properties: {
                      status: {
                        type: "string",
                      },

                      simulated: {
                        type: "boolean",
                      },
                    },
                  },
                },
              },

              example: {
                gateway: "Juntos Se Faz",

                data: {
                  status: "ok",
                  simulated: true,
                },
              },
            },
          },
        },

        "502": {
          description: "Falha na comunicação com o gateway.",

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  code: {
                    type: "string",
                  },

                  message: {
                    type: "string",
                  },
                },
              },
            },
          },
        },

        "504": {
          description: "Tempo limite do gateway excedido.",

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  code: {
                    type: "string",
                  },

                  message: {
                    type: "string",
                  },
                },
              },
            },
          },
        },

        "500": {
          description: "Erro interno da aplicação.",

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  code: {
                    type: "string",
                  },

                  message: {
                    type: "string",
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};
