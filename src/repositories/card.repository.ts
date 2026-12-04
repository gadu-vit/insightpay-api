import { prisma } from "../config/database";

// Dados necessários para salvar um cartão
interface CreateCardData {
  customerId: string;
  gatewayToken: string;
  cardholderName: string;
  brand: string;
  lastFourDigits: string;
  expirationMonth: number;
  expirationYear: number;
}

export class CardRepository {
  // Cadastra um cartão
  async create(data: CreateCardData) {
    return prisma.savedPaymentMethod.create({
      data: {
        ...data,
        active: true,
      },
    });
  }

  // Busca um cartão pelo ID
  async findById(id: string) {
    return prisma.savedPaymentMethod.findUnique({
      where: { id },
    });
  }

  // Lista de cartões ativos de um cliente
  async findByCustomerId(customerId: string) {
    return prisma.savedPaymentMethod.findMany({
      where: {
        customerId,
        active: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // Desativa um cartão
  async deactivate(id: string) {
    return prisma.savedPaymentMethod.update({
      where: { id },
      data: {
        active: false,
      },
    });
  }
}
