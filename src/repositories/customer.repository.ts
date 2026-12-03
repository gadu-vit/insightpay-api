import { prisma } from "../config/database";

import {
  CreateCustomerInput,
  ListCustomersInput,
} from "../schemas/customer.schema";

export class CustomerRepository {
  async create(data: CreateCustomerInput) {
    return prisma.customer.create({
      data,
    });
  }

  async findById(id: string) {
    return prisma.customer.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string) {
    return prisma.customer.findUnique({
      where: { email },
    });
  }

  async findAll({ page, limit }: ListCustomersInput) {
    const skip = (page - 1) * limit;

    const [customers, total] = await prisma.$transaction([
      prisma.customer.findMany({
        skip,
        take: limit,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      }),

      prisma.customer.count(),
    ]);

    return {
      customers,
      total,
    };
  }
}
