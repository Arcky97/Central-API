import { TableSchema } from "../../types/schema";

export const financeItemsSchema: TableSchema = {
  version: 1,
  strict: true,
  database: "core",
  table: "financeItems",

  columns: {
    id: {
      type: "INT",
      primaryKey: true,
      autoIncrement: true
    },

    itemId: {
      type: "CHAR(32)",
      nullable: false
    },

    userId: {
      type: "CHAR(32)",
      nullable: false
    },

    name: {
      type: "VARCHAR(255)",
      nullable: false
    },

    type: {
      type: "ENUM('income','expense')",
      nullable: false
    },

    amountMinor: {
      type: "INT",
      unsigned: true,
      nullable: false
    },

    currency: {
      type: "CHAR(3)",
      nullable: false
    },

    method: {
      type: "VARCHAR(32)",
      nullable: false 
    },

    transactionDate: {
      type: "CHAR(10)",
      nullable: false 
    },

    createdAt: {
      type: "TIMESTAMP",
      default: "CURRENT_TIMESTAMP"
    },

    updatedAt: {
      type: "TIMESTAMP",
      default: "CURRENT_TIMESTAMP",
      onUpdate: "CURRENT_TIMESTAMP"
    }
  },

  indexes: [
    {
      name: "idx_finance_item_id",
      columns: ["itemId"],
      unique: true 
    },
    {
      name: "idx_finance_user_date",
      columns: ["userId", "transactionDate"]
    }
  ]
}