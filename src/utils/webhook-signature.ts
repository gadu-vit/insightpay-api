import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "../config/env";

// Gera a assinatura de um webhook
export function generateWebhookSignature(payload: string | Buffer): string {
  return createHmac("sha256", env.WEBHOOK_SECRET).update(payload).digest("hex");
}

// Verifica se a assinatura recebida é válida
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
): boolean {
  // Valida o formato da assinatura
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
    return false;
  }

  const expectedSignature = generateWebhookSignature(payload);

  const receivedBuffer = Buffer.from(signature, "hex");

  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  return timingSafeEqual(receivedBuffer, expectedBuffer);
}
