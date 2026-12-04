import z from "zod";

export const getAllFinanceItemsSchema = z.object({
  googleAccountId: z.string().min(1)
});

export const getFinanceItemSchema = z.object({
  id: z.coerce.number().int().positive()
});

export const getFinanceItemUpdateSchema = z.object({
  id: z.coerce.number().int().positive(),
})