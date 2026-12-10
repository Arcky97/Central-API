export interface FinanceItemRow {
  id: number;
  itemId: string;
  userId: string;
  name: string;
  type: "income" | "expense";
  amountMinor: number;
  currency: string;
  method: string;
  transactionDate: string;
  createdAt: Date;
  updatedAt: Date;
}

// Create DTO
export type CreateFinanceItem = Omit<FinanceItemRow, 
  "id" |
  "createdAt" |
  "updatedAt"
>

// Update DTO
export type UpdateFinanceItem = Partial<CreateFinanceItem>;

// Public DTO
export type PublicFinanceItem = Omit<FinanceItemRow, "id">;
