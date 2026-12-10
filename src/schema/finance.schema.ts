import z from "zod";

export const getFinanceItemSchema = z.object({
  date: z.string()
    .regex(
      /^(\d{4}|\d{4}-\d{2}|\d{4}-\d{2}-\d{2})$/,
      "Expected YYYY, YYYY-MM or YYYY-MM-DD"
    )
    .refine(value => {
      const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
      if (!match) return false;

      const year = Number(match[1]);
      const month = match[2] ? Number(match[2]) : 1;
      const day = match[3] ? Number(match[3]) : 1;
      const date = new Date(year, month - 1, day);

      return year > 0 &&
        month >= 1 &&
        month <= 12 &&
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day;
    }, "Date is invalid")
    .optional()
});

export const getFinanceItemCreateSchema = z.object({
  name: z.string().trim().min(1),
  type: z.enum(["income", "expense"]),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().trim().length(3).transform(value => value.toUpperCase()),
  method: z.string().trim().min(1),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

export const getFinanceItemParamSchema = z.object({
  itemId: z.string().min(1)
});

export const getFinanceItemUpdateBodySchema = z.object({
  name: z.string().trim().min(1).optional(),
  type: z.enum(["income", "expense"]).optional(),
  amountMinor: z.number().int().nonnegative().optional(),
  currency: z.string().trim().length(3).transform(value => value.toUpperCase()).optional(),
  method: z.string().trim().min(1).optional(),
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
}).refine(data => Object.keys(data).length > 0, "At least one field is required");