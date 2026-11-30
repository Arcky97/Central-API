import { TableSchema } from "../../types/schema";

export const googleAccountsSchema: TableSchema = {
  version: 1,
  strict: true,
  database: "auth",
  table: "googleAccounts",
  
  columns: {
    id: {
      type: "INT",
      primaryKey: true,
      autoIncrement: true
    },
    googleSubjectHash: {
      type: "CHAR(64)",
      nullable: false
    },
    createdAt: {
      type: "TIMESTAMP",
      default: "CURRENT_TIMESTAMP"
    }
  },
  indexes: [
    {
      name: "idx_finance_google_subject",
      columns: ["googleSubjectHash"],
      unique: true
    }
  ]
};