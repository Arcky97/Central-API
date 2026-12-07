import { FinanceItemsRepository } from "../database/repositories/core/FinanceItemsRepository";
import { CreateFinanceItem, PublicFinanceItem, UpdateFinanceItem } from "../database/types/finance-items.type";
import { randomBytes } from "node:crypto";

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

  static async addFinanceItem(
    userId: string,
    data: Omit<CreateFinanceItem, "itemId" | "userId">
  ): Promise<PublicFinanceItem> {
    const itemId = randomBytes(16).toString("hex");

    await FinanceItemRepo.create({
      ...data,
      itemId,
      userId
    });

    const item = await FinanceItemRepo.findOne({ itemId, userId });
    if (!item) {
      throw new Error("Could not retrieve the finance item after creation.");
    }

    return item;
  }

  static async updateFinanceItem(userId: string, itemId: string, data: UpdateFinanceItem) {
    const item = await FinanceItemRepo.findOne({
      userId, itemId
    });

    if (!item) return false;

    await FinanceItemRepo.updateWhere({ userId, itemId }, data);
    return true;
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