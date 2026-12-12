import z from "zod";
import { baseProcedure } from "../init";
import { router } from "../trpc";
import { MongoClient, ObjectId } from "mongodb";
import { waitUntil } from "@vercel/functions";
import { PIntegrationFront } from "plurography";
import { TRPCError } from "@trpc/server";

export const IntegrationMetadata = z.object({
  aaid: z
    .string()
    .min(1)
    .max(40)
    .refine((id) => !parkedIds.includes(id as (typeof parkedIds)[0]), {
      message: "ID cannot be a native auto-proxy command.",
    })
    .refine((id) => !id.includes(" "), {
      message: "Cannot contain spaces.",
    })
    .optional(),
  openWithAlterReplacement: z.url().max(500).optional(),
  openWithTagReplacement: z.url().max(500).optional(),
  openWithSystemReplacement: z.url().max(500).optional(),
});

export type IntegrationMetadataType = z.infer<typeof IntegrationMetadata>;

const parkedIds = [
  "status",
  "alter",
  "clear-latch",
  "a",
  "cl",
  "l",
  "lch",
  "latch",
  "off",
  "shutup",
] as const;

export const DeveloperRouter = router({
  updateApplicationMetadata: baseProcedure
    .input(z.object({ data: IntegrationMetadata, id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Not logged in" });

      const clients = ctx.webDatabase.collection("oauthClient");
      const db = ctx.botDatabase;
      const fronts = db.collection<PIntegrationFront>("fronts");
      const oauthClient = await clients.findOne({ clientId: input.id })

      if (!oauthClient) throw new TRPCError({ code: "BAD_REQUEST", message: "Doesn't exist." });
      if (input.data.aaid) {
        const existing = await clients.findOne({ "metadata.aaid": input.data.aaid });

        if (existing) throw new TRPCError({ code: "BAD_REQUEST", message: "Already taken." });
      }

      await clients.updateOne(
        {
          $and: [{ userId: new ObjectId(ctx.session.user.id) }, { clientId: input.id }],
        },
        { $set: { metadata: { ...oauthClient.metadata, ...input.data }} },
      );

      if (input.data.aaid)
        await fronts.updateMany({ clientId: input.id }, { $set: { aiapId: input.data.aaid } });

      return { success: true };
    }),
});
