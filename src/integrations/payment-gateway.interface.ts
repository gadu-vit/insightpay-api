export interface GatewayStatus {
  status: string;
  simulated?: boolean;
}

// Dados enviados ao gateway para criar um pagamento
export interface GatewayPaymentInput {
  amount: number;
  method: string;
  reference: string;
  card_token?: string;
}

// Dados recebidos do gateway da criação do pagamento
export interface GatewayPaymentResponse {
  id: string;
  status: string;
  pix_code?: string;
  simulated?: boolean;
}

// Dados enviados para cadastrar um cartão
export interface GatewayCardInput {
  cardholder_name: string;
  brand: string;
  last_four_digits: string;
  expiration_month: number;
  expiration_year: number;
  reference: string;
}

// Resposta do cartão de crédito
export interface GatewayCardResponse {
  id: string;
  status: string;
  simulated?: boolean;
}

// Operações de atualização de pagamentos
export type GatewayPaymentAction =
  | "approve"
  | "decline"
  | "cancel"
  | "expire"
  | "refund";

// Operações disponíveis no gateway
export interface PaymentGateway {
  getStatus(): Promise<GatewayStatus>;

  createPayment(data: GatewayPaymentInput): Promise<GatewayPaymentResponse>;

  getPayment(id: string): Promise<GatewayPaymentResponse>;

  createCard(data: GatewayCardInput): Promise<GatewayCardResponse>;

  getCard(id: string): Promise<GatewayCardResponse>;

  updatePaymentStatus(
    id: string,
    action: GatewayPaymentAction,
  ): Promise<GatewayPaymentResponse>;
}
