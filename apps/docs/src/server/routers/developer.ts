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
  openWithAlterReplacement: z.string().max(500).optional(),
  openWithTagReplacement: z.string().max(500).optional(),
});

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

  // updateAIAPID: baseProcedure
  //   .input(
  //     z.object({
  //       newId: z
  //         .string()
  //         .min(1)
  //         .max(40)
  //         .refine((id) => !parkedIds.includes(id as (typeof parkedIds)[0]), {
  //           message: "ID cannot be a native auto-proxy command.",
  //         })
  //         .refine((id) => !id.includes(" "), {
  //           message: "Cannot contain spaces.",
  //         }),
  //       integrationId: z.string(),
  //     }),
  //   )
  //   .mutation(async ({ ctx, input }) => {
  //     const session = ctx.session;

  //     if (!session) throw new Error("Session error.");

  //     const clients = ctx.webDatabase.collection("oauthClient");
  //     const db = ctx.botDatabase;
  //     const fronts = db.collection<PIntegrationFront>("fronts");
  //     const existing = await clients.findOne({ "metadata.aaid": input.newId });

  //     if (existing) throw new Error("Already taken.");

  //     const modified = await clients.updateOne(
  //       {
  //         $and: [{ userId: new ObjectId(session.user.id) }, { clientId: input.integrationId }],
  //       },
  //       { $set: { "metadata.aaid": input.newId } },
  //     );

  //     if (modified.modifiedCount !== 1) throw new Error("Failed to find OAuth client");

  //     await fronts.updateMany({ clientId: input.integrationId }, { $set: { aiapId: input.newId } });

  //     return { success: true };
  //   }),
});
