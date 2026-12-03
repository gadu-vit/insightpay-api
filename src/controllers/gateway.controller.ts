import { Request, Response } from "express";
import axios from "axios";

import { GatewayService } from "../services/gateway.service";

export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  async getStatus(_req: Request, res: Response) {
    try {
      const status = await this.gatewayService.getStatus();
      return res.status(200).json({
        gateway: "Juntos Se Faz",
        data: status,
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error("Erro na integração com o gateway:", {
          message: error.message,
          code: error.code,
          status: error.response?.status,
          data: error.response?.data,
        });
      }

      return res.status(500).json({
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Erro interno do servidor.",
        },
      });
    }
  }
}
