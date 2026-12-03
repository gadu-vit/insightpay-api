import { z } from "zod";

// Validação do cadastro de clientes
export const createCustomerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "O nome deve possuir pelo menos 3 caracteres.")
      .max(120, "O nome deve possuir no máximo 120 caracteres."),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Informe um e-mail válido.")
      .max(254, "O e-mail informado é muito longo."),
  })
  .strict();

// Validação do identificador do cliente
export const customerIdSchema = z.object({
  id: z.string().uuid("Identificador de cliente inválido."),
});

// Validação dos parâmetros de paginação
export const listCustomersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Tipagens inferidas automaticamente
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export type ListCustomersInput = z.infer<typeof listCustomersSchema>;
