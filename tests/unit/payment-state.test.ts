import { describe, it, expect } from "vitest";
import { PaymentStatus } from "@prisma/client";

import {
  canTransition,
  validateTransition,
} from "../../src/domain/payment-state";

import { AppError } from "../../src/errors/app.error";

describe("Payment State Machine", () => {
  // Transições permitidas
  describe("Transições válidas", () => {
    it.each([
      [PaymentStatus.CREATED, PaymentStatus.PENDING],
      [PaymentStatus.CREATED, PaymentStatus.APPROVED],
      [PaymentStatus.CREATED, PaymentStatus.DECLINED],
      [PaymentStatus.CREATED, PaymentStatus.FAILED],
      [PaymentStatus.CREATED, PaymentStatus.UNKNOWN],
      [PaymentStatus.PENDING, PaymentStatus.APPROVED],
      [PaymentStatus.PENDING, PaymentStatus.DECLINED],
      [PaymentStatus.PENDING, PaymentStatus.CANCELLED],
      [PaymentStatus.PENDING, PaymentStatus.EXPIRED],
      [PaymentStatus.APPROVED, PaymentStatus.REFUNDED],
    ])("deve permitir %s para %s", (currentStatus, newStatus) => {
      expect(canTransition(currentStatus, newStatus)).toBe(true);

      expect(() => validateTransition(currentStatus, newStatus)).not.toThrow();
    });
  });

  // Transições proibidas
  describe("Transições inválidas", () => {
    it.each([
      [PaymentStatus.CREATED, PaymentStatus.REFUNDED],
      [PaymentStatus.PENDING, PaymentStatus.REFUNDED],
      [PaymentStatus.APPROVED, PaymentStatus.PENDING],
      [PaymentStatus.APPROVED, PaymentStatus.CANCELLED],
      [PaymentStatus.CANCELLED, PaymentStatus.APPROVED],
      [PaymentStatus.DECLINED, PaymentStatus.APPROVED],
      [PaymentStatus.EXPIRED, PaymentStatus.APPROVED],
      [PaymentStatus.REFUNDED, PaymentStatus.APPROVED],
      [PaymentStatus.FAILED, PaymentStatus.PENDING],
      [PaymentStatus.UNKNOWN, PaymentStatus.APPROVED],
      [PaymentStatus.PENDING, PaymentStatus.PENDING],
    ])("deve impedir %s para %s", (currentStatus, newStatus) => {
      expect(canTransition(currentStatus, newStatus)).toBe(false);

      expect(() => validateTransition(currentStatus, newStatus)).toThrow(
        AppError,
      );
    });
  });

  // Validação do erro de negócio
  describe("Tratamento de erros", () => {
    it("deve retornar conflito HTTP 409 para transição inválida", () => {
      expect(() =>
        validateTransition(PaymentStatus.CANCELLED, PaymentStatus.APPROVED),
      ).toThrow(
        expect.objectContaining({
          statusCode: 409,
          code: "INVALID_STATUS_TRANSITION",
        }),
      );
    });
  });
});
