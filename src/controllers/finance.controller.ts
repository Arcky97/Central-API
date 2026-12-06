import { Response } from "express";
import { GoogleSessionRequest } from "../middleware/google-session";
import { SessionController } from "./session.controller";
import { FinanceService } from "../services/finance.service";
import { googleAccountRepository } from "../database/repositories/auth/googleAccountRepository";
import { getFinanceItemUpdateSchema } from "../schema/finance.schema";
import { removeUndefined } from "../database/utils/removeUndefined";

const financeAccountRepo = new googleAccountRepository();

export class FinanceController {
  static async getAllFinanceItems(req: GoogleSessionRequest, res: Response) {
    const account = await this.getAccount(req, res);
    if (!account) return;

    const items = await FinanceService.getAllFinanceItems(account.publicId);

    res.json(items);
  }

  static async getFinanceItemsForMonth(req: GoogleSessionRequest, res: Response) {
    const account = await this.getAccount(req, res);
    if (!account) return;

  }

  static async createFinanceItem(req: GoogleSessionRequest, res: Response) {
    const data = getFinanceItemUpdateSchema.parse(req.body);
    const account = await this.getAccount(req, res);
    if (!account) return;

    const updatedData = removeUndefined(data);
    const created = FinanceService.addFinanceItem(account.publicId, updatedData);
    if (!created) return res.status(404).json({ success: false, message: "Google Account not found." });

    res.status(201).json(created);
  }

  static async updateFinanceItem(req: GoogleSessionRequest, res: Response) {

  }

  static async removeFinanceItem(req: GoogleSessionRequest, res: Response) {

  }

  private static async getAccount(req: GoogleSessionRequest, res: Response) {
    const publicId = (req as GoogleSessionRequest).publicId;
    if (!publicId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return null;
    }

    const account = financeAccountRepo.getByPublicId(publicId);
    if (!account) {
      res.status(404).json({ success: false, message: "no connected Google account found;"});
      return null;
    }

    return account;
  }
}