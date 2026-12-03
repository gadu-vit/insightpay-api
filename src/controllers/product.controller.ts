import { Request, Response, NextFunction } from "express";

import { ProductService } from "../services/product.service";

import { productIdSchema, listProductsSchema } from "../schemas/product.schema";

export class ProductController {
  constructor(private readonly productService: ProductService) {}

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = productIdSchema.parse(req.params);
      const product = await this.productService.findById(id);

      return res.status(200).json(product);
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const params = listProductsSchema.parse(req.query);
      const result = await this.productService.findAll(params);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
