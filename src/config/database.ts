import { PrismaClient } from "@prisma/client";
import { env } from "./env";

// Instância compartilhada do cliente do banco de dados
export const prisma = new PrismaClient({
  datasourceUrl: env.DATABASE_URL,
});
