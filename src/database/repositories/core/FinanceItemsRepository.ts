import { CreateFinanceItem, FinanceItemRow, PublicFinanceItem, UpdateFinanceItem } from "../../types/finance-items.type";
import { Repository } from "../base/Repository";

export class FinanceItemsRepository extends Repository<FinanceItemRow, CreateFinanceItem, UpdateFinanceItem, PublicFinanceItem> {
  constructor() {
    super("financeItems", "core");
  }

  
}