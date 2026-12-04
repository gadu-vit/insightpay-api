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
import { CardRepository } from "../repositories/card.repository";

import { PaymentGateway } from "../integrations/payment-gateway.interface";
import {
  CreatePaymentInput,
  ListPaymentsInput,
} from "../schemas/payment.schema";
import { AppError } from "../errors/app.error";

export class PaymentService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly productRepository: ProductRepository,
    private readonly cardRepository: CardRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  // Verifica se a chave pertence à mesma compra
  private reusePayment(payment: Payment, data: CreatePaymentInput) {
    if (
      payment.customerId !== data.customerId ||
      payment.productId !== data.productId ||
      payment.method !== data.method ||
      payment.savedPaymentMethodId !== (data.savedPaymentMethodId ?? null)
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

  private async validateCard(cardId: string, customerId: string) {
    const card = await this.cardRepository.findById(cardId);

    // Verifica se o cartão existe e pertence ao cliente
    if (!card || card.customerId !== customerId) {
      throw new AppError(
        "Cartão não encontrado para este cliente.",
        404,
        "CARD_NOT_FOUND",
      );
    }

    // Verifica se o cartão está ativo
    if (!card.active) {
      throw new AppError("O cartão está desativado.", 422, "CARD_INACTIVE");
    }

    // Verifica a validade do cartão
    const now = new Date();

    const expired =
      card.expirationYear < now.getFullYear() ||
      (card.expirationYear === now.getFullYear() &&
        card.expirationMonth < now.getMonth() + 1);

    if (expired) {
      throw new AppError("O cartão está vencido.", 422, "CARD_EXPIRED");
    }

    return card;
  }

  // Cria um pagamento
  async create(data: CreatePaymentInput, idempotencyKey: string) {
    // Verifica se o pagamento já existe
    const existingPayment =
      await this.paymentRepository.findByIdempotencyKey(idempotencyKey);

    if (existingPayment) {
      return this.reusePayment(existingPayment, data);
    }

    // Verifica se o cliente existe
    const customer = await this.customerRepository.findById(data.customerId);

    if (!customer) {
      throw new AppError("Cliente não encontrado.", 404, "CUSTOMER_NOT_FOUND");
    }

    // Verifica se o produto existe e está ativo
    const product = await this.productRepository.findById(data.productId);

    if (!product) {
      throw new AppError(
        "Produto não encontrado ou indisponível.",
        404,
        "PRODUCT_NOT_FOUND",
      );
    }

    // Valida o preço do produto
    if (product.priceInCents <= 0) {
      throw new AppError(
        "O produto possui um preço inválido.",
        422,
        "INVALID_PRODUCT_PRICE",
      );
    }

    // Valida o cartão, quando necessário
    let cardToken: string | undefined;

    if (data.method === "CREDIT_CARD") {
      if (!data.savedPaymentMethodId) {
        throw new AppError(
          "Selecione um cartão para realizar o pagamento.",
          400,
          "CARD_REQUIRED",
        );
      }

      const card = await this.validateCard(
        data.savedPaymentMethodId,
        customer.id,
      );

      cardToken = card.gatewayToken;
    }

    // Registra o pagamento no banco
    let payment: Payment;

    try {
      payment = await this.paymentRepository.create({
        customerId: customer.id,
        productId: product.id,
        method: data.method,
        amountInCents: product.priceInCents,
        idempotencyKey,
        savedPaymentMethodId: data.savedPaymentMethodId,
      });
    } catch (error) {
      // Proteção contra requisições simultâneas duplicadas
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

    // Envia o pagamento ao gateway
    let gatewayResponse;

    try {
      gatewayResponse = await this.gateway.createPayment({
        amount: payment.amountInCents / 100,
        method: payment.method.toLowerCase(),
        reference: payment.id,
        card_token: cardToken,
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

    // Valida a resposta do gateway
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

    // Converte o status externo para o status interno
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

    // Exige código PIX somente em pagamentos pix pendentes
    if (
      payment.method === "PIX" &&
      status === PaymentStatus.PENDING &&
      (typeof gatewayResponse.pix_code !== "string" ||
        !gatewayResponse.pix_code.trim())
    ) {
      status = PaymentStatus.UNKNOWN;
    }

    // Atualiza o pagamento no banco e registra o histórico
    const updatedPayment = await this.paymentRepository.updateStatus(
      payment.id,
      PaymentStatus.CREATED,

      {
        status,
        source: PaymentUpdateSource.GATEWAY,
        gatewayId: gatewayResponse.id,

        pixCode:
          payment.method === "PIX" &&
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

  // Lista pagamentos com informações de paginação
  async findAll(params: ListPaymentsInput) {
    const { payments, total } = await this.paymentRepository.findAll(params);

    return {
      data: payments,

      pagination: {
        page: params.page,
        limit: params.limit,
        total,

        totalPages: Math.ceil(total / params.limit),
      },
    };
  }

  // Consulta o histórico de um pagamento
  async findHistory(id: string) {
    // Verifica se o pagamento existe
    const payment = await this.findById(id);

    // Recupera o histórico de alterações
    const history = await this.paymentRepository.findHistory(id);

    return {
      paymentId: payment.id,
      currentStatus: payment.status,
      history,
    };
  }
}
