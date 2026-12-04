import { Request, Response, NextFunction } from "express";

import { PaymentService } from "../services/payment.service";

import {
  createPaymentSchema,
  paymentIdSchema,
  idempotencyKeySchema,
  listPaymentsSchema,
} from "../schemas/payment.schema";

export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // Cria um pagamento
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createPaymentSchema.parse(req.body);

      const idempotencyKey = idempotencyKeySchema.parse(
        req.get("Idempotency-Key"),
      );

      const result = await this.paymentService.create(data, idempotencyKey);

      return res
        .location(`/api/v1/payments/${result.payment.id}`)
        .status(result.reused ? 200 : 201)
        .json(result);
    } catch (error) {
      next(error);
    }
  }

  // Consulta um pagamento
  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = paymentIdSchema.parse(req.params);

      const payment = await this.paymentService.findById(id);

      return res.status(200).json(payment);
    } catch (error) {
      next(error);
    }
  }

  // Lista pagamentos com os filtros informados
  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      // Valida os parâmetros da consulta
      const params = listPaymentsSchema.parse(req.query);

      const result = await this.paymentService.findAll(params);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  // Consulta o histórico de um pagamento
  async findHistory(req: Request, res: Response, next: NextFunction) {
    try {
      // Valida o identificador recebido
      const { id } = paymentIdSchema.parse(req.params);

      const result = await this.paymentService.findHistory(id);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
