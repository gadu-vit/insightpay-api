import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

// Define as variáveis de ambiente esperadas pela aplicação
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  GATEWAY_BASE_URL: z.string().url(),

  GATEWAY_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().url(),

  WEBHOOK_SECRET: z
    .string()
    .min(32, "O segredo do webhook deve possuir pelo menos 32 caracteres."),
});

// Valida as configurações antes de iniciara aplicação
const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Variáveis de ambiente inválidas:",
    result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  );

  process.exit(1);
}

export const env = result.data;
