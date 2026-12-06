import { CreateGoogleAccount, GoogleAccountRow, PublicGoogleAccount, UpdateGoogleAccount } from "../../types/google-accounts.type";
import { query } from "../../query";
import { Repository } from "../base/Repository";

export class googleAccountRepository extends Repository<GoogleAccountRow, CreateGoogleAccount, UpdateGoogleAccount, PublicGoogleAccount> {
  constructor() {
    super("googleAccounts", "auth");
  }

  async getByPublicId(publicId: string) {
    return this.findOne({ publicId });
  }

  async getOrCreateBySubjectHash(googleSubjectHash: string, publicId: string) {
    await query(this.db, {
      sql: `INSERT INTO googleAccounts (googleSubjectHash, publicId)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE id = id`
    }, [googleSubjectHash, publicId]);

    const account = await this.findOne({ googleSubjectHash });
    if (!account) {
      throw new Error("Could not identify the Google account after upsert.");
    }

    return account;
  }
}