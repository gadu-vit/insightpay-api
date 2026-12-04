import axios from "axios";
import { randomUUID } from "node:crypto";
import { SavedPaymentMethod } from "@prisma/client";

import { CardRepository } from "../repositories/card.repository";
import { CustomerRepository } from "../repositories/customer.repository";

import { PaymentGateway } from "../integrations/payment-gateway.interface";
import { CreateCardInput } from "../schemas/card.schema";
import { AppError } from "../errors/app.error";

export class CardService {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly gateway: PaymentGateway,
  ) {}

  // Remove a referência interna do gateway da resposta
  private formatCard(card: SavedPaymentMethod) {
    return {
      id: card.id,
      customerId: card.customerId,
      cardholderName: card.cardholderName,
      brand: card.brand,
      lastFourDigits: card.lastFourDigits,
      expirationMonth: card.expirationMonth,
      expirationYear: card.expirationYear,
      active: card.active,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
    };
  }

  // Cadastr um cartão
  async create(data: CreateCardInput) {
    // Verifica se o cliente existe
    const customer = await this.customerRepository.findById(data.customerId);

    if (!customer) {
      throw new AppError("Cliente não encontrado.", 404, "CUSTOMER_NOT_FOUND");
    }

    let gatewayResponse;

    try {
      gatewayResponse = await this.gateway.createCard({
        cardholder_name: data.cardholderName,
        brand: data.brand,
        last_four_digits: data.lastFourDigits,
        expiration_month: data.expirationMonth,
        expiration_year: data.expirationYear,
        reference: randomUUID(),
      });
    } catch (error) {
      const isTimeout =
        axios.isAxiosError(error) &&
        (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT");

      throw new AppError(
        "Não foi possível cadastrar o cartão no gateway.",
        isTimeout ? 504 : 502,
        isTimeout ? "GATEWAY_TIMEOUT" : "GATEWAY_ERROR",
      );
    }

    // Valida a resposta do gateway
    if (
      !gatewayResponse ||
      typeof gatewayResponse.id !== "string" ||
      !gatewayResponse.id.trim() ||
      gatewayResponse.simulated !== true
    ) {
      throw new AppError(
        "Resposta inválida do gateway.",
        502,
        "INVALID_GATEWAY_RESPONSE",
      );
    }

    // Salva o cartão no banco de dados
    const card = await this.cardRepository.create({
      ...data,
      gatewayToken: gatewayResponse.id,
    });

    return this.formatCard(card);
  }

  // Lista os cartões ativos de um cliente
  async findByCustomerId(customerId: string) {
    const customer = await this.customerRepository.findById(customerId);

    if (!customer) {
      throw new AppError("Cliente não encontrado.", 404, "CUSTOMER_NOT_FOUND");
    }

    const cards = await this.cardRepository.findByCustomerId(customerId);

    return cards.map((card) => this.formatCard(card));
  }

  // Desativa um cartão
  async deactivate(id: string) {
    const card = await this.cardRepository.findById(id);

    if (!card) {
      throw new AppError("Cartão não encontrado.", 404, "CARD_NOT_FOUND");
    }

    // Se já estiver desativado, retorna o registro
    if (!card.active) {
      return this.formatCard(card);
    }

    const updateCard = await this.cardRepository.deactivate(id);

    return this.formatCard(updateCard);
  }
}
