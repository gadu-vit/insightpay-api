import { Request, Response, NextFunction } from "express";

import { CardService } from "../services/card.service";

import { createCardSchema, cardIdSchema } from "../schemas/card.schema";

import { customerIdSchema } from "../schemas/customer.schema";
import { AppError } from "../errors/app.error";

export class CardController {
  constructor(private readonly cardService: CardService) {}

  // Cadastra um cartão
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createCardSchema.parse(req.body);
      const card = await this.cardService.create(data);

      return res.status(201).json(card);
    } catch (error) {
      next(error);
    }
  }

  // Lista cartões de um cliente
  async findByCustomerId(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = customerIdSchema.parse(req.params);
      const cards = await this.cardService.findByCustomerId(id);

      return res.status(200).json(cards);
    } catch (error) {
      next(error);
    }
  }

  // Desativa um cartão
  async deactivate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = customerIdSchema.parse(req.params);
      const card = await this.cardService.deactivate(id);

      return res.status(200).json(card);
    } catch (error) {
      next(error);
    }
  }
}
