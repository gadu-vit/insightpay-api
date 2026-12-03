export interface GatewayStatus {
  status: string;
  simulated?: boolean;
}

// Dados enviados ao gateway
export interface GatewayPaymentInput {
  amount: number;
  method: string;
  reference: string;
}

// Dados recebidos do gateway
export interface GatewayPaymentResponse {
  id: string;
  status: string;
  pix_code?: string;
}

// Operações disponíveis no gateway
export interface PaymentGateway {
  getStatus(): Promise<GatewayStatus>;

  createPayment(data: GatewayPaymentInput): Promise<GatewayPaymentResponse>;

  getPayment(id: string): Promise<GatewayPaymentResponse>;
}
