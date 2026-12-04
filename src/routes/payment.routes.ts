import { Router } from "express";

import { PaymentRepository } from "../repositories/payment.repository";
import { CustomerRepository } from "../repositories/customer.repository";
import { ProductRepository } from "../repositories/product.repository";
import { CardRepository } from "../repositories/card.repository";

import { JuntosSeFazAdapter } from "../integrations/juntos-se-faz/gateway.adapter";

import { PaymentService } from "../services/payment.service";
import { PaymentController } from "../controllers/payment.controller";

const router = Router();

// Instancia os Repositories
const paymentRepository = new PaymentRepository();
const customerRepository = new CustomerRepository();
const productRepository = new ProductRepository();
const cardRepository = new CardRepository();

// Instancia o gateway
const gateway = new JuntosSeFazAdapter();

// Instancia o Service
const paymentService = new PaymentService(
  paymentRepository,
  customerRepository,
  productRepository,
  cardRepository,
  gateway,
);

// Instancia o Controller
const paymentController = new PaymentController(paymentService);

// Criação de pagamento
router.post("/", (req, res, next) => {
  return paymentController.create(req, res, next);
});

// Consulta de pagamento
router.get("/:id", (req, res, next) => {
  return paymentController.findById(req, res, next);
});

export default router;
