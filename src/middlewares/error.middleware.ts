import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

import { AppError } from "../errors/app.error";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  // Erros de validação
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados inválidos.",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
    });

    return;
  }

  // Erros de negócio
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });

    return;
  }

  // Violação de restrição de unicidade
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    res.status(409).json({
      error: {
        code: "DUPLICATE_RESOURCE",
        message: "Já existe um registro com esses dados.",
      },
    });

    return;
  }

  // JSON inválido
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "O JSON informado é inválido.",
      },
    });

    return;
  }

  // Trata erros relacionados ao processamento do corpo da requisição
  if (typeof error === "object" && error !== null) {
    // Identifica o tipo de erro retornado pelo middleware do Express
    const httpError = error as {
      type?: string;
    };

    // Verifica se o corpo da requisição excede o limite de tamanho permitido
    if (httpError.type === "entity.too.large") {
      res.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "O corpo da requisição excede o limite permitido.",
        },
      });

      return;
    }

    // Verifica se a codificação ou compressão do corpo é suportada
    if (httpError.type === "encoding.unsupported") {
      res.status(415).json({
        error: {
          code: "UNSUPPORTED_ENCODING",
          message: "Codificação da requisição não suportada.",
        },
      });

      return;
    }
  }

  // Erros inesperados
  console.error("Erro interno:", {
    name: error instanceof Error ? error.name : "UnknownError",
  });

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Erro interno do servidor.",
    },
  });
}
