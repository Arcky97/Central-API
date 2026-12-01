import { getOAuthClient } from "../clients/oauth/oauth-clients";
import { OAuthProvider } from "../clients/oauth/oauth.type";

export class OAuthService {
  static getAuthorizationUrl(
    provider: OAuthProvider,
    state?: string,
    prompt?: "select_account" | "consent"
  ) {
    const client = getOAuthClient(provider);

    return client.getAuthorizationUrl(state, prompt);
  }

  static async authenticate<TMetadata>(
    provider: OAuthProvider,
    code: string
  ) {
    const client = getOAuthClient<TMetadata>(provider);

    const tokens = await client.exchangeCode(code);
    const user = await client.getUser(tokens);

    return {
      user,
      tokens
    };
  }
}