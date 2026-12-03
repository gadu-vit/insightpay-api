import { ProductRepository } from "../repositories/product.repository";
import { ListProductsInput } from "../schemas/product.schema";
import { AppError } from "../errors/app.error";

export class ProductService {
  constructor(private readonly productRepository: ProductRepository) {}

  // Consulta individual
  async findById(id: string) {
    const product = await this.productRepository.findById(id);

    if (!product) {
      throw new AppError(
        "Produto não encontrado ou indisponível.",
        404,
        "PRODUCT_NOT_FOUND",
      );
    }

    return product;
  }

  // Listagem com paginação
  async findAll(params: ListProductsInput) {
    const { products, total } = await this.productRepository.findAll(params);

    return {
      data: products,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    };
  }
}
