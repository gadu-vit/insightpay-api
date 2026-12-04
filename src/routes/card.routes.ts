import { Router } from "express";

import { CardRepository } from "../repositories/card.repository";
import { CustomerRepository } from "../repositories/customer.repository";

import { JuntosSeFazAdapter } from "../integrations/juntos-se-faz/gateway.adapter";

import { CardService } from "../services/card.service";
import { CardController } from "../controllers/card.controller";

const router = Router();

// Instancia os Repositórios
const cardRepository = new CardRepository();
const customerRepository = new CustomerRepository();

// Instancia o gateway
const gateway = new JuntosSeFazAdapter();

// Instancia o service
const cardService = new CardService(
  cardRepository,
  customerRepository,
  gateway,
);

// Instancia o controller
const cardController = new CardController(cardService);

// Cadastro de cartão
router.post("/cards", (req, res, next) => {
  return cardController.create(req, res, next);
});

// Listagem de cartões
router.get("/customers/:id/cards", (req, res, next) => {
  return cardController.findByCustomerId(req, res, next);
});

// Desativação de cartão
router.patch("/cards/:id/deactivate", (req, res, next) => {
  return cardController.deactivate(req, res, next);
});

export default router;
