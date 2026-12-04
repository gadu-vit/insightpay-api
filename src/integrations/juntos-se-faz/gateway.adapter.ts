import { gatewayClient } from "./gateway.client";

import {
  PaymentGateway,
  GatewayStatus,
  GatewayPaymentInput,
  GatewayPaymentResponse,
  GatewayCardInput,
  GatewayCardResponse,
  GatewayPaymentAction,
} from "../payment-gateway.interface";

export class JuntosSeFazAdapter implements PaymentGateway {
  // Verifica a disponibilidade do gateway
  async getStatus(): Promise<GatewayStatus> {
    const response = await gatewayClient.get("/health");

    return response.data;
  }

  // Cria um pagamento
  async createPayment(
    data: GatewayPaymentInput,
  ): Promise<GatewayPaymentResponse> {
    const response = await gatewayClient.post("/payments", {
      amount: data.amount,
      method: data.method,
      reference: data.reference,
      currency: "BRL",
      card_token: data.card_token,
    });

    return response.data;
  }

  // Consulta um pagamento
  async getPayment(id: string): Promise<GatewayPaymentResponse> {
    const response = await gatewayClient.get(
      `/payments/${encodeURIComponent(id)}`,
    );

    return response.data;
  }

  async createCard(data: GatewayCardInput): Promise<GatewayCardResponse> {
    const response = await gatewayClient.post("/cards", data);

    return response.data;
  }

  // Consultar um cartão
  async getCard(id: string): Promise<GatewayCardResponse> {
    const response = await gatewayClient.get(
      `/cards/${encodeURIComponent(id)}`,
    );

    return response.data;
  }

  // Solicita uma atualização de status ao gateway
  async updatePaymentStatus(
    id: string,
    action: GatewayPaymentAction,
  ): Promise<GatewayPaymentResponse> {
    const response = await gatewayClient.post(
      `/payments/${encodeURIComponent(id)}/${action}`,
      {},
    );

    return response.data;
  }
}
