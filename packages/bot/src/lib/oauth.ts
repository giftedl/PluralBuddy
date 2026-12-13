import { ObjectId } from "mongodb";
import { mongoClient } from "@/mongodb";

export type OAuthClient = {
    clientId: string;
    metadata: {
      aaid?: string | undefined;
      openWithAlterReplacement?: string | undefined;
      openWithTagReplacement?: string | undefined;
      openWithSystemReplacement?: string | undefined;
    };
    icon?: string | undefined;
    name: string;
  }

export const getOAuthConsents = async (userId: string, requiresScopeMatch?: boolean) => {
  const appDb = mongoClient.db(process.env.WEBSITE_DB ?? "");
  const accounts = appDb.collection<{ accountId: string; userId: ObjectId }>("account");
  const matchingAccount = await accounts.findOne({ accountId: userId });

  if (!matchingAccount) return [];

  const consents = appDb.collection<{
    clientId: string;
    userId: ObjectId;
    scopes: string | string[];
  }>("oauthConsent");
  const clients = appDb.collection<OAuthClient>("oauthClient");

  const userConsents = await consents
    .find({ userId: new ObjectId(matchingAccount.userId) })
    .toArray();

  return Promise.all(
    userConsents
      .filter((v) => (requiresScopeMatch ? v.scopes.includes("system:ai-ap") : true))
      .map(async (v) => ({
        ...v,
        ...(await clients.findOne({ clientId: v.clientId })),
      })),
  );
};
