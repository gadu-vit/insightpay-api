import { Router } from "express";

import { CustomerRepository } from "../repositories/customer.repository";
import { CustomerService } from "../services/customer.service";
import { CustomerController } from "../controllers/customer.controller";

const router = Router();

// Injeção de dependências
const customerRepository = new CustomerRepository();
const customerService = new CustomerService(customerRepository);
const customerController = new CustomerController(customerService);

// Cadastro
router.post("/", (req, res, next) => {
  return customerController.create(req, res, next);
});

// Listagem
router.get("/", (req, res, next) => {
  return customerController.findAll(req, res, next);
});

// Consulta individual
router.get("/:id", (req, res, next) => {
  return customerController.findById(req, res, next);
});

export default router;
