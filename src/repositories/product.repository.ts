import { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import { ListProductsInput } from "../schemas/product.schema";

export class ProductRepository {
  // Busca um produto ativo pelo ID
  async findById(id: string) {
    return prisma.product.findFirst({
      where: {
        id,
        active: true,
      },
    });
  }

  // Lista de produtos com filtros e paginação
  async findAll(params: ListProductsInput) {
    const { page, limit, search, minPrice, maxPrice, sortBy, order } = params;

    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      active: true,
    };

    // Filtro por nome
    if (search) {
      where.name = {
        contains: search,
        mode: "insensitive",
      };
    }

    // Filtro por faixa de preço
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceInCents = {
        gte: minPrice,
        lte: maxPrice,
      };
    }

    // Consulta dos produtos e total de registros
    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [sortBy]: order }, { id: "asc" }],
      }),

      prisma.product.count({
        where,
      }),
    ]);

    return {
      products,
      total,
    };
  }
}
