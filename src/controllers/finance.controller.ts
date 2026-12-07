import { Response } from "express";
import { GoogleSessionRequest } from "../middleware/google-session";
import { FinanceService } from "../services/finance.service";
import { googleAccountRepository } from "../database/repositories/auth/googleAccountRepository";
import { getFinanceItemSchema, getFinanceItemCreateSchema, getFinanceItemParamSchema, getFinanceItemUpdateBodySchema } from "../schema/finance.schema";
import { removeUndefined } from "../database/utils/removeUndefined";

const financeAccountRepo = new googleAccountRepository();

export class FinanceController {
  static async getAllFinanceItems(req: GoogleSessionRequest, res: Response) {
    const account = await FinanceController.getAccount(req, res);
    if (!account) return;

    const { date } = getFinanceItemSchema.parse(req.params);

    if (!date) {
      const items = await FinanceService.getAllFinanceItems(account.publicId);
      return res.json(items);
    } 
    
    const range = FinanceController.parseDateRange(date);

    const items = await FinanceService.getFinanceItemsForDateRange(
      account.publicId,
      range.from,
      range.to
    );
    
    res.json(items);
  }

  static async createFinanceItem(req: GoogleSessionRequest, res: Response) {
    const data = getFinanceItemCreateSchema.parse(req.body);
    const account = await FinanceController.getAccount(req, res);
    if (!account) return;

    const updatedData = removeUndefined(data);
    const created = await FinanceService.addFinanceItem(account.publicId, updatedData);
    if (!created) return res.status(404).json({ success: false, message: "Google Account not found." });

    res.status(201).json(created);
  }

  static async updateFinanceItem(req: GoogleSessionRequest, res: Response) {
    const { itemId } = getFinanceItemParamSchema.parse(req.params);

    const data = getFinanceItemUpdateBodySchema.parse(req.body);

    const account = await FinanceController.getAccount(req, res);
    if (!account) return;

    const updatedData = removeUndefined(data);
    const updated = await FinanceService.updateFinanceItem(account.publicId, itemId, updatedData);

    if (!updated) return res.status(404).json({ success: false, message: "Finance Item not found."});

    res.json({ success: true, message: "Finance Item updated successfully."});
  }

  static async removeFinanceItem(req: GoogleSessionRequest, res: Response) {
    const { itemId } = getFinanceItemParamSchema.parse(req.params);

    const account = await FinanceController.getAccount(req, res);
    if (!account) return;

    const removed = await FinanceService.removeFinanceItem(account.publicId, itemId);

    if (!removed) return res.status(404).json({
      success: false,
      message: "Finance Item not found."
    });

    res.json({
      success: true,
      message: "Finance Item removed successfully."
    });
  }

  private static async getAccount(req: GoogleSessionRequest, res: Response) {
    const accountId = req.googleAccountId;
    if (!accountId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return null;
    }

    const account = await financeAccountRepo.findOne({ id: accountId });
    if (!account) {
      res.status(404).json({ success: false, message: "no connected Google account found;"});
      return null;
    }

    return account;
  }

  private static parseDateRange(date: string): { from: Date; to: Date } {
    const yearMatch = /^(\d{4})$/.exec(date);

    if (yearMatch) {
      const year = Number(yearMatch[1]);

      return {
        from: new Date(year, 0, 1),
        to: new Date(year + 1, 0, 1),
      };
    }

    const monthMatch = /^(\d{4})-(\d{2})$/.exec(date);

    if (monthMatch) {
      const year = Number(monthMatch[1]);
      const month = Number(monthMatch[2]);

      if (month < 1 || month > 12) {
        throw new Error("Invalid month");
      }

      return {
        from: new Date(year, month - 1, 1),
        to: new Date(year, month, 1),
      };
    }

    const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

    if (dayMatch) {
      const year = Number(dayMatch[1]);
      const month = Number(dayMatch[2]);
      const day = Number(dayMatch[3]);

      const from = new Date(year, month - 1, day);

      // Controleer dat de datum echt bestaat
      if (
        from.getFullYear() !== year ||
        from.getMonth() !== month - 1 ||
        from.getDate() !== day
      ) {
        throw new Error("Invalid date");
      }

      const to = new Date(from);
      to.setDate(to.getDate() + 1);

      return { from, to };
    }

    throw new Error(
      "Invalid date format. Expected YYYY, YYYY-MM or YYYY-MM-DD"
    );
  }
}