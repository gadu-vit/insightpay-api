import { PaymentGateway, GatewayStatus } from "../payment-gateway.interface";
import { gatewayClient } from "./gateway.client";

export class JuntosSeFazAdapter implements PaymentGateway {
  async getStatus(): Promise<GatewayStatus> {
    const response = await gatewayClient.get<GatewayStatus>("/health");

    return response.data;
  }
}
