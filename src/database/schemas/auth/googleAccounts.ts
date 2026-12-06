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

    publicId: {
      type: "CHAR(32)",
      nullable: false
    },

    googleSubjectHash: {
      type: "CHAR(64)",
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
      name: "idx_finance_google_subject",
      columns: ["googleSubjectHash"],
      unique: true
    },
    {
      name: "idx_google_auth_user",
      columns: ["authUserId"],
      unique: true
    },
    {
      name: "idx_google_public_id",
      columns: ["publicId"],
      unique: true
    }
  ]
};