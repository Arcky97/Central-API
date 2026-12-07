import { FinanceItemsRepository } from "../database/repositories/core/FinanceItemsRepository";
import { CreateFinanceItem, PublicFinanceItem, UpdateFinanceItem } from "../database/types/finance-items.type";

const FinanceItemRepo = new FinanceItemsRepository();

export class FinanceService {
  static async getAllFinanceItems(userId: string): Promise<PublicFinanceItem[]> {
    return FinanceItemRepo.findMany({
      userId
    });
  }

  static async getFinanceItemsForDateRange(userId: string, from: Date, to: Date, limit?: number): Promise<PublicFinanceItem[]> {
    return FinanceItemRepo.findManyByDate(userId, from, to, limit);
  }

  static async addFinanceItem(data: CreateFinanceItem) {
    return FinanceItemRepo.create(data);
  }

  static async updateFinanceItem(userId: string, itemId: string, data: UpdateFinanceItem) {
    return FinanceItemRepo.updateWhere({ userId, itemId }, data);
  }

  static async removeFinanceItem(userId: string, itemId: string) {
    const item = await FinanceItemRepo.findOne({
      userId, itemId
    });

    if (!item) return false;

    await FinanceItemRepo.deleteWhere({ userId, itemId });
    return true;
  }
}