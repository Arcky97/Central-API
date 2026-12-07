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