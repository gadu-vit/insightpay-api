// Configurações fictícias utilizadas exclusivamente nos testes
process.env.NODE_ENV = "test";

process.env.PORT = "3001";

process.env.GATEWAY_BASE_URL = "https://gateway.example.com/api/v1";

process.env.GATEWAY_TOKEN = "insightpay-test-token";

process.env.DATABASE_URL =
  "postgresql://test:test@localhost:5433/insightpay_test";

process.env.WEBHOOK_SECRET = "insightpay-test-secret-not-for-production";
