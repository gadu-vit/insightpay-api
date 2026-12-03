import { Router } from "express";

import { ProductRepository } from "../repositories/product.repository";
import { ProductService } from "../services/product.service";
import { ProductController } from "../controllers/product.controller";

const router = Router();

// Injeção de dependência
const productRepository = new ProductRepository();
const productService = new ProductService(productRepository);
const productController = new ProductController(productService);

// Listagem de produtos
router.get("/", (req, res, next) => {
  return productController.findAll(req, res, next);
});

// Consulta individual
router.get("/:id", (req, res, next) => {
  return productController.findById(req, res, next);
});

export default router;
