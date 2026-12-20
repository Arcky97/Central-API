import { query } from "../../query";
import { CreateFinanceItem, FinanceItemRow, PublicFinanceItem, UpdateFinanceItem } from "../../types/finance-items.type";
import { Repository } from "../base/Repository";
import { formatDateOnly } from "../../utils/formatDateOnly";

export class FinanceItemsRepository extends Repository<FinanceItemRow, CreateFinanceItem, UpdateFinanceItem, PublicFinanceItem> {
  constructor() {
    super("financeItems", "core");
  }

  protected mapRow(row: FinanceItemRow): PublicFinanceItem {
    const { id: _id, ...item } = row;
    return item;
  }
  
  async findManyByDate(userId: string, from: Date, to: Date, limit?: number): Promise<PublicFinanceItem[]> {
    let sql = `
      SELECT * 
      FROM ${this.tableName}
      WHERE userId = ? 
        AND transactionDate >= ?
        AND transactionDate < ?`;
    
    const params: (string | number)[] = [
      userId,
      formatDateOnly(from),
      formatDateOnly(to)
    ];

    if (limit !== undefined) {
      sql += `LIMIT ?`;
      params.push(limit);
    }

    const result = await query<FinanceItemRow[]>(
      this.db,
      { sql },
      params
    );

    return result.map(row => this.mapRow(row));
  }
}