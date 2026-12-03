import { Prisma } from "@prisma/client";
import { CustomerRepository } from "../repositories/customer.repository";
import { AppError } from "../errors/app.error";

import {
  CreateCustomerInput,
  ListCustomersInput,
} from "../schemas/customer.schema";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";

export class CustomerService {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async create(data: CreateCustomerInput) {
    const existingCustomer = await this.customerRepository.findByEmail(
      data.email,
    );

    if (existingCustomer) {
      throw new AppError(
        "Já existe um cliente com este e-mail.",
        409,
        "CUSTOMER_ALREADY_EXISTS",
      );
    }

    try {
      return await this.customerRepository.create(data);
    } catch (error) {
      // Proteção contra cadastros simultâneos
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          "Já existe um cliente com este e-mail.",
          409,
          "CUSTOMER_ALREADY_EXISTS",
        );
      }

      throw error;
    }
  }

  async findById(id: string) {
    const customer = await this.customerRepository.findById(id);

    if (!customer) {
      throw new AppError("Cliente não encontrado.", 404, "CUSTOMER_NOT_FOUND");
    }

    return customer;
  }

  async findAll(params: ListCustomersInput) {
    const { customers, total } = await this.customerRepository.findAll(params);

    return {
      data: customers,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  }
}
