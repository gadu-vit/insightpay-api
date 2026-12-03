import { z } from "zod";

// Validação do identificador do produto
export const productIdSchema = z.object({
  id: z.string().uuid("Identificador de produto inválido."),
});

// Validação dos filtros e da paginação
export const listProductsSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    search: z.string().trim().min(1).max(120).optional(),

    minPrice: z.coerce.number().int().min(0).max(2147483647).optional(),

    maxPrice: z.coerce.number().int().min(0).max(2147483647).optional(),

    sortBy: z.enum(["name", "priceInCents", "createdAt"]).default("name"),

    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "O preço mínimo não pode ser maior que o máximo.",
      path: ["minPrice"],
    },
  );

export type ListProductsInput = z.infer<typeof listProductsSchema>;
