import { PaymentStatus } from "@prisma/client";
import { AppError } from "../errors/app.error";

// Transições permitidas para cada status
const allowedTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  CREATED: [
    PaymentStatus.PENDING,
    PaymentStatus.APPROVED,
    PaymentStatus.DECLINED,
    PaymentStatus.FAILED,
    PaymentStatus.UNKNOWN,
  ],

  PENDING: [
    PaymentStatus.APPROVED,
    PaymentStatus.DECLINED,
    PaymentStatus.CANCELLED,
    PaymentStatus.EXPIRED,
  ],

  APPROVED: [PaymentStatus.REFUNDED],

  DECLINED: [],

  CANCELLED: [],

  EXPIRED: [],

  REFUNDED: [],

  FAILED: [],

  UNKNOWN: [],
};

// Verifica se uma transição é permitida
export function canTransition(
  currentStatus: PaymentStatus,
  newStatus: PaymentStatus,
): boolean {
  return allowedTransitions[currentStatus].includes(newStatus);
}

// Valida a transição e lança um erro quando inválida
export function validateTransition(
  currentStatus: PaymentStatus,
  newStatus: PaymentStatus,
): void {
  if (!canTransition(currentStatus, newStatus)) {
    throw new AppError(
      `Não é permitido alterar o pagamento de ${currentStatus} para ${newStatus}.`,
      409,
      "INVALID_STATUS_TRANSITION",
    );
  }
}
