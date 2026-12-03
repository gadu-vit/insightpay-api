import { Request, Response, NextFunction } from "express";

import { CustomerService } from "../services/customer.service";

import {
  createCustomerSchema,
  customerIdSchema,
  listCustomersSchema,
} from "../schemas/customer.schema";

export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createCustomerSchema.parse(req.body);
      const customer = await this.customerService.create(data);

      return res
        .location(`/api/v1/customers/${customer.id}`)
        .status(201)
        .json(customer);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = customerIdSchema.parse(req.params);
      const customer = await this.customerService.findById(id);

      return res.status(200).json(customer);
    } catch (error) {
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const params = listCustomersSchema.parse(req.query);
      const result = await this.customerService.findAll(params);

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
