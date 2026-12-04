import { CreateGoogleAccount, GoogleAccountRow, PublicGoogleAccount, UpdateGoogleAccount } from "../../types/google-accounts.type";
import { Repository } from "../base/Repository";

export class googleAccountRepository extends Repository<GoogleAccountRow, CreateGoogleAccount, UpdateGoogleAccount, PublicGoogleAccount> {
  constructor() {
    super("googleAccounts", "auth");
  }

  async getBygoogleAccountId(googleAccountId: number) {
    return this.findOne({ googleAccountId })
  }
}