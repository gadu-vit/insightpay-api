import axios from "axios";

import {
  Payment,
  PaymentStatus,
  PaymentUpdateSource,
  Prisma,
} from "@prisma/client";

import { PaymentRepository } from "../repositories/payment.repository";
import { CustomerRepository } from "../repositories/customer.repository";
import { ProductRepository } from "../repositories/product.repository";

import { PaymentGateway } from "../integrations/payment-gateway.interface";
import { CreatePaymentInput } from "../schemas/payment.schema";
import { AppError } from "../errors/app.error";

export class PaymentService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly productRepository: ProductRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  // Verifica se a chave pertence à mesma compra
  private reusePayment(payment: Payment, data: CreatePaymentInput) {
    if (
      payment.customerId !== data.customerId ||
      payment.productId !== data.productId ||
      payment.method !== data.method
    ) {
      throw new AppError(
        "Esta chave já foi utilizada em outra compra.",
        409,
        "IDEMPOTENCY_CONFLICT",
      );
    }

    return {
      payment,
      reused: true,
    };
  }

  // Cria um pagamento
  async create(data: CreatePaymentInput, idempotencyKey: string) {
    // 1. Verifica se o pagamento já existe
    const existingPayment =
      await this.paymentRepository.findByIdempotencyKey(idempotencyKey);

    if (existingPayment) {
      return this.reusePayment(existingPayment, data);
    }

    // 2. Verifica o método de pagamento
    if (data.method !== "PIX") {
      throw new AppError(
        "Método de pagamento ainda indisponível.",
        422,
        "PAYMENT_METHOD_UNAVAILABLE",
      );
    }

    // 3. Verifica se o cliente existe
    const customer = await this.customerRepository.findById(data.customerId);

    if (!customer) {
      throw new AppError("Cliente não encontrado.", 404, "CUSTOMER_NOT_FOUND");
    }

    // 4. Verifica se o produto existe e está ativo
    const product = await this.productRepository.findById(data.productId);

    if (!product) {
      throw new AppError(
        "Produto não encontrado ou indisponível.",
        404,
        "PRODUCT_NOT_FOUND",
      );
    }

    if (product.priceInCents <= 0) {
      throw new AppError(
        "O produto possui um preço inválido.",
        422,
        "INVALID_PRODUCT_PRICE",
      );
    }

    // 5. Registra o pagamento no banco
    let payment: Payment;

    try {
      payment = await this.paymentRepository.create({
        customerId: customer.id,
        productId: product.id,
        method: data.method,
        amountInCents: product.priceInCents,
        idempotencyKey,
      });
    } catch (error) {
      // Proteção contra requisições simultâneas
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const existing =
          await this.paymentRepository.findByIdempotencyKey(idempotencyKey);

        if (existing) {
          return this.reusePayment(existing, data);
        }
      }

      throw error;
    }

    // 6. Solicita o pagamento ao gateway
    let gatewayResponse;

    try {
      gatewayResponse = await this.gateway.createPayment({
        amount: payment.amountInCents / 100,
        method: "pix",
        reference: payment.id,
      });
    } catch (error) {
      const isTimeout =
        axios.isAxiosError(error) &&
        (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT");

      const errorCode = isTimeout ? "GATEWAY_TIMEOUT" : "GATEWAY_ERROR";

      // Não sabemos se o gateway processou a solicitação
      await this.paymentRepository.updateStatus(
        payment.id,
        PaymentStatus.CREATED,

        {
          status: PaymentStatus.UNKNOWN,
          source: PaymentUpdateSource.GATEWAY,
          failureReason: errorCode,
        },
      );

      throw new AppError(
        "Não foi possível confirmar a criação do pagamento.",
        isTimeout ? 504 : 502,
        errorCode,
      );
    }

    // 7. Valida a resposta do gateway
    if (
      !gatewayResponse ||
      typeof gatewayResponse.id !== "string" ||
      !gatewayResponse.id.trim() ||
      typeof gatewayResponse.status !== "string"
    ) {
      await this.paymentRepository.updateStatus(
        payment.id,
        PaymentStatus.CREATED,
        {
          status: PaymentStatus.UNKNOWN,
          source: PaymentUpdateSource.GATEWAY,
          failureReason: "INVALID_GATEWAY_RESPONSE",
        },
      );

      throw new AppError(
        "Resposta inválida do gateway.",
        502,
        "INVALID_GATEWAY_RESPONSE",
      );
    }

    // 8. Converte o status externo para o status interno
    let status: PaymentStatus;

    switch (gatewayResponse.status.toLowerCase()) {
      case "pending":
        status = PaymentStatus.PENDING;
        break;

      case "approved":
        status = PaymentStatus.APPROVED;
        break;

      case "declined":
        status = PaymentStatus.DECLINED;
        break;

      case "failed":
        status = PaymentStatus.FAILED;
        break;

      default:
        status = PaymentStatus.UNKNOWN;
    }

    // Valida o código PIX quando o pagamento está pendente
    if (
      status === PaymentStatus.PENDING &&
      (typeof gatewayResponse.pix_code !== "string" ||
        !gatewayResponse.pix_code.trim())
    ) {
      status = PaymentStatus.UNKNOWN;
    }

    // 9. Atualiza o pagamento no banco
    const updatedPayment = await this.paymentRepository.updateStatus(
      payment.id,
      PaymentStatus.CREATED,

      {
        status,
        source: PaymentUpdateSource.GATEWAY,
        gatewayId: gatewayResponse.id,

        pixCode:
          typeof gatewayResponse.pix_code === "string"
            ? gatewayResponse.pix_code
            : undefined,

        failureReason:
          status === PaymentStatus.UNKNOWN
            ? "INVALID_GATEWAY_RESPONSE"
            : undefined,
      },
    );

    if (status === PaymentStatus.UNKNOWN) {
      throw new AppError(
        "Não foi possível confirmar o status do pagamento.",
        502,
        "INVALID_GATEWAY_RESPONSE",
      );
    }

    return {
      payment: updatedPayment,
      reused: false,
    };
  }

  // Consulta um pagamento pelo ID
  async findById(id: string) {
    const payment = await this.paymentRepository.findById(id);

    if (!payment) {
      throw new AppError("Pagamento não encontrado.", 404, "PAYMENT_NOT_FOUND");
    }

    return payment;
  }
}
