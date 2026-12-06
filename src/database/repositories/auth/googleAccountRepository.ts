import { CreateGoogleAccount, GoogleAccountRow, PublicGoogleAccount, UpdateGoogleAccount } from "../../types/google-accounts.type";
import { Repository } from "../base/Repository";

export class googleAccountRepository extends Repository<GoogleAccountRow, CreateGoogleAccount, UpdateGoogleAccount, PublicGoogleAccount> {
  constructor() {
    super("googleAccounts", "auth");
  }

  async getByPublicId(publicId: number) {
    return this.findOne({ publicId })
  }
}