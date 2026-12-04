import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { AxiosError } from "axios";

// ==========================================
// Mocks das dependências externas
// ==========================================

const mocks = vi.hoisted(() => ({
  findCustomer: vi.fn(),
  findProduct: vi.fn(),
  findCard: vi.fn(),
  findPayment: vi.fn(),
  findByIdempotencyKey: vi.fn(),
  createPayment: vi.fn(),
  updateStatus: vi.fn(),
  gatewayCreatePayment: vi.fn(),
}));

vi.mock("../../src/config/database", () => ({
  prisma: {},
}));

vi.mock("../../src/repositories/customer.repository", () => ({
  CustomerRepository: class {
    findById = mocks.findCustomer;
  },
}));

vi.mock("../../src/repositories/product.repository", () => ({
  ProductRepository: class {
    findById = mocks.findProduct;
  },
}));

vi.mock("../../src/repositories/card.repository", () => ({
  CardRepository: class {
    findById = mocks.findCard;
  },
}));

vi.mock("../../src/repositories/payment.repository", () => ({
  PaymentRepository: class {
    findById = mocks.findPayment;

    findByIdempotencyKey = mocks.findByIdempotencyKey;

    create = mocks.createPayment;

    updateStatus = mocks.updateStatus;
  },
}));

vi.mock("../../src/integrations/juntos-se-faz/gateway.adapter", () => ({
  JuntosSeFazAdapter: class {
    createPayment = mocks.gatewayCreatePayment;
  },
}));

import app from "../../src/app";

// ==========================================
// Dados fictícios
// ==========================================

const customerId = "6ae69a02-e189-446f-8c48-ad938409a210";
const productId = "10000000-0000-4000-8000-000000000001";
const paymentId = "14092c8f-066b-4031-a671-95625f07d91d";

const idempotencyKey = "http-test-payment-001";

const validBody = {
  customerId,
  productId,
  method: "PIX",
};

const createdPayment = {
  id: paymentId,
  customerId,
  productId,
  gatewayId: null,
  idempotencyKey,
  method: "PIX",
  status: "CREATED",
  amountInCents: 9990,
  currency: "BRL",
  pixCode: null,
  paymentUrl: null,
  failureReason: null,
  savedPaymentMethodId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const pendingPayment = {
  ...createdPayment,
  gatewayId: "payments_http_test_001",
  status: "PENDING",
  pixCode: "SIMULATED_PIX_NOT_PAYABLE_test_001",
};

// ==========================================
// Testes HTTP
// ==========================================

describe("Payments HTTP", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.findCustomer.mockResolvedValue({
      id: customerId,
      name: "Cliente Teste",
      email: "cliente@example.com",
    });

    mocks.findProduct.mockResolvedValue({
      id: productId,
      name: "Curso de Desenvolvimento Web",
      priceInCents: 9990,
      active: true,
    });

    mocks.findByIdempotencyKey.mockResolvedValue(null);

    mocks.findPayment.mockResolvedValue(pendingPayment);

    mocks.createPayment.mockResolvedValue(createdPayment);

    mocks.updateStatus.mockResolvedValue(pendingPayment);

    mocks.gatewayCreatePayment.mockResolvedValue({
      id: "payments_http_test_001",
      status: "pending",
      pix_code: "SIMULATED_PIX_NOT_PAYABLE_test_001",
      simulated: true,
    });
  });

  describe("POST /api/v1/payments", () => {
    it("deve criar pagamento e retornar HTTP 201", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(201);

      expect(response.body).toMatchObject({
        reused: false,

        payment: {
          id: paymentId,
          status: "PENDING",
          amountInCents: 9990,
        },
      });

      expect(response.headers.location).toBe(`/api/v1/payments/${paymentId}`);

      expect(mocks.gatewayCreatePayment).toHaveBeenCalledTimes(1);
    });

    it("deve reutilizar pagamento e retornar HTTP 200", async () => {
      mocks.findByIdempotencyKey.mockResolvedValue(pendingPayment);

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(200);

      expect(response.body.reused).toBe(true);

      expect(mocks.gatewayCreatePayment).not.toHaveBeenCalled();

      expect(mocks.createPayment).not.toHaveBeenCalled();
    });

    it("deve retornar HTTP 409 para conflito de idempotência", async () => {
      mocks.findByIdempotencyKey.mockResolvedValue(pendingPayment);

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send({
          ...validBody,
          method: "BOLETO",
        });

      expect(response.status).toBe(409);

      expect(response.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    });

    it("deve retornar HTTP 400 sem chave de idempotência", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .send(validBody);

      expect(response.status).toBe(400);

      expect(response.body.error.code).toBe("VALIDATION_ERROR");

      expect(mocks.gatewayCreatePayment).not.toHaveBeenCalled();
    });

    it("deve retornar HTTP 400 para método inválido", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send({
          ...validBody,
          method: "INVALID",
        });

      expect(response.status).toBe(400);

      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("deve impedir manipulação do valor do pagamento", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send({
          ...validBody,
          amountInCents: 1,
        });

      expect(response.status).toBe(400);

      expect(mocks.createPayment).not.toHaveBeenCalled();

      expect(mocks.gatewayCreatePayment).not.toHaveBeenCalled();
    });

    it("deve retornar HTTP 404 para cliente inexistente", async () => {
      mocks.findCustomer.mockResolvedValue(null);

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(404);

      expect(response.body.error.code).toBe("CUSTOMER_NOT_FOUND");
    });

    it("deve retornar HTTP 404 para produto indisponível", async () => {
      mocks.findProduct.mockResolvedValue(null);

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(404);

      expect(response.body.error.code).toBe("PRODUCT_NOT_FOUND");
    });

    it("deve retornar HTTP 502 para falha do gateway", async () => {
      mocks.gatewayCreatePayment.mockRejectedValue(
        new AxiosError("Falha de comunicação", "ERR_NETWORK"),
      );

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(502);

      expect(response.body.error.code).toBe("GATEWAY_ERROR");

      expect(mocks.updateStatus).toHaveBeenCalledWith(
        paymentId,
        "CREATED",
        expect.objectContaining({
          status: "UNKNOWN",
        }),
      );
    });

    it("deve retornar HTTP 504 para timeout do gateway", async () => {
      mocks.gatewayCreatePayment.mockRejectedValue(
        new AxiosError("Timeout", "ECONNABORTED"),
      );

      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send(validBody);

      expect(response.status).toBe(504);

      expect(response.body.error.code).toBe("GATEWAY_TIMEOUT");
    });

    it("deve retornar HTTP 400 para JSON inválido", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .set("Content-Type", "application/json")
        .send('{"customerId":');

      expect(response.status).toBe(400);

      expect(response.body.error.code).toBe("INVALID_JSON");
    });

    it("deve retornar HTTP 413 para corpo excessivamente grande", async () => {
      const response = await request(app)
        .post("/api/v1/payments")
        .set("Idempotency-Key", idempotencyKey)
        .send({
          content: "a".repeat(110 * 1024),
        });

      expect(response.status).toBe(413);

      expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    });
  });

  describe("GET /api/v1/payments/:id", () => {
    it("deve retornar pagamento existente com HTTP 200", async () => {
      const response = await request(app).get(`/api/v1/payments/${paymentId}`);

      expect(response.status).toBe(200);

      expect(response.body.id).toBe(paymentId);

      expect(response.body.status).toBe("PENDING");
    });

    it("deve retornar HTTP 404 para pagamento inexistente", async () => {
      mocks.findPayment.mockResolvedValue(null);

      const response = await request(app).get(`/api/v1/payments/${paymentId}`);

      expect(response.status).toBe(404);

      expect(response.body.error.code).toBe("PAYMENT_NOT_FOUND");
    });

    it("deve retornar HTTP 400 para UUID inválido", async () => {
      const response = await request(app).get("/api/v1/payments/invalid-id");

      expect(response.status).toBe(400);

      expect(response.body.error.code).toBe("VALIDATION_ERROR");

      expect(mocks.findPayment).not.toHaveBeenCalled();
    });
  });
});
