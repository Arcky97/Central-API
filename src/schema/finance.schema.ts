import z from "zod";

export const getAllFinanceItemsSchema = z.object({
  userId: z.string().min(1)
});

export const getFinanceItemSchema = z.object({
  id: z.coerce.number().int().positive(),
  date: z.string()
    .regex(
      /^(\d{4}|\d{4}-\d{2}|\d{4}-\d{2}-\d{2})$/,
      "Expected YYYY, YYYY-MM or YYYY-MM-DD"
    )
    .optional()
});

export const getFinanceItemCreateSchema = z.object({
  itemId: z.string().min(1),
  userId: z.string().min(1),
  name: z.string(),
  type: z.enum(["income", "expense"]),
  amountMinor: z.number(),
  currency: z.string(),
  method: z.string(),
  transactionDate: z.date()
});

export const getFinanceItemParamSchema = z.object({
  itemId: z.string().min(1)
});

export const getFinanceItemUpdateBodySchema = z.object({
  name: z.string(),
  type: z.enum(["income", "expense"]).optional(),
  amountMinor: z.number().optional(),
  currency: z.string().optional(),
  method: z.string().optional(),
  transactionDate: z.date().optional()
})