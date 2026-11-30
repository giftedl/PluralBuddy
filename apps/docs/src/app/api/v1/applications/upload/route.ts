import { auth } from "@/lib/auth";
import clientPromise from "@/server/db";
import { createUploadRoute, r2Storage } from "@uploadcn/server";
import { headers } from "next/headers";
import { S3mini } from "s3mini";

import z from "zod";

const ImageUploadMeta = z.object({
  applicationId: z.string(),
});

const s3 = new S3mini({
  accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  endpoint: `https://${process.env.ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.BUCKET_NAME}`,
  region: "auto",
});

export const { POST } = createUploadRoute({
  storage: r2Storage({
    accountId: process.env.ACCOUNT_ID!,
    bucket: process.env.BUCKET_NAME!,
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    // A custom domain or r2.dev URL for reading objects:
    publicUrl: process.env.BUCKET_URL!,
  }),
  maxFileSize: 1_000_000,
  allowedTypes: ["image/*"],
  onUploadComplete: async (ctx) => {
    const imageMetadata = ImageUploadMeta.parse(ctx.meta);
    console.log(ctx);
    await auth.api.updateOAuthClient({
      body: { client_id: imageMetadata.applicationId, update: { logo_uri: ctx.url } },
      headers: await headers(),
    });
  },
  getKey: async (ctx) => {
    const imageMetadata = ImageUploadMeta.parse(ctx.meta);

    const client = await clientPromise;
    await client.connect();
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session) throw new Error("No session");

    const clients = client.db(`${process.env.ENV}-pluralbuddy-app`).collection("oauthClient");
    const existing = await clients.findOne({ clientId: imageMetadata.applicationId });

    if (!existing) throw new Error("No such application");

    if (String(existing.userId) !== session?.user.id) throw new Error("User doesn't match");

    const objects = await s3.listObjects("/", `app-assets/${imageMetadata.applicationId}`);
    await s3.deleteObjects((objects ?? []).map((c) => c.Key));

    return `app-assets/${imageMetadata.applicationId}/icon.${ctx.file.type.split("/")[1]}`;
  },
  authorize: async (ctx) => {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session) throw new Error("No session");

    // ????
    return undefined;
  },
});
