export interface GatewayStatus {
  status: string;
  environment?: string;
  simulated?: boolean;
}

// Contrato que oa gateways de pagamento devem implementar
export interface PaymentGateway {
  getStatus(): Promise<GatewayStatus>;
}
