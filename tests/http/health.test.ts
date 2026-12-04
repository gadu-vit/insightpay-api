import { describe, it, expect, vi } from "vitest";
import request from "supertest";

// Impede a utilização do banco de dados real
vi.mock("../../src/config/database", () => ({
  prisma: {},
}));

import app from "../../src/app";

describe("Health and Application HTTP", () => {
  describe("GET /api/v1/health", () => {
    it("deve retornar HTTP 200", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.status).toBe(200);
    });

    it("deve retornar informações da aplicação", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.body).toMatchObject({
        status: "ok",
        service: "InsightPay API",
      });

      expect(response.body.timestamp).toBeDefined();

      expect(typeof response.body.uptime).toBe("number");
    });

    it("deve retornar conteúdo JSON", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.headers["content-type"]).toMatch(/application\/json/);
    });
  });

  describe("Segurança HTTP", () => {
    it("não deve expor o cabeçalho X-Powered-By", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.headers["x-powered-by"]).toBeUndefined();
    });

    it("deve incluir cabeçalhos de segurança do Helmet", async () => {
      const response = await request(app).get("/api/v1/health");

      expect(response.headers["x-content-type-options"]).toBe("nosniff");

      expect(response.headers["x-frame-options"]).toBeDefined();
    });
  });

  describe("Rotas inexistentes", () => {
    it("deve retornar HTTP 404", async () => {
      const response = await request(app).get("/api/v1/rota-inexistente");

      expect(response.status).toBe(404);
    });
  });

  describe("Documentação OpenAPI", () => {
    it("deve disponibilizar a especificação em JSON", async () => {
      const response = await request(app).get("/api/docs.json");

      expect(response.status).toBe(200);

      expect(response.body.openapi).toBe("3.0.3");

      expect(response.body.info.title).toBe("InsightPay API");
    });

    it("deve documentar os endpoints principais", async () => {
      const response = await request(app).get("/api/docs.json");

      expect(response.body.paths).toHaveProperty("/api/v1/payments");

      expect(response.body.paths).toHaveProperty("/api/v1/webhooks/payments");

      expect(response.body.paths).toHaveProperty("/api/v1/cards");
    });
  });
});
