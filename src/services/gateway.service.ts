import {
  PaymentGateway,
  GatewayStatus,
} from "../integrations/payment-gateway.interface";

export class GatewayService {
  constructor(private readonly gateway: PaymentGateway) {}

  async getStatus(): Promise<GatewayStatus> {
    return this.gateway.getStatus();
  }
}
