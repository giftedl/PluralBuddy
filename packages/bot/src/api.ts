import { styleText } from "node:util";
import { zValidator } from "@hono/zod-validator";
import { register } from "@prometheus-io/client";
import { Hono } from "hono";
import { trimTrailingSlash } from "hono/trailing-slash";
import { type ImportStage, maxAlterCount, PSystemObject } from "plurography";
import { Container, TextDisplay, type BaseResource } from "seyfert";
import { MessageFlags } from "seyfert/lib/types";
import z from "zod";
import { build, client } from ".";
import { ImportStagingValidation } from "./api-types";
import type { StatisticResource } from "./cache/statistics";
import { emojis } from "./lib/emojis";
import { importControllers } from "./lib/importing/importControllers";
import { getLanguageByUserId } from "./lib/lang";
import { loadedApplicationCommands, mentionCommand } from "./lib/mention-command";
import { createSystemOperation } from "./lib/system-operation";
import { alterCollection, mainDb, mongoClient, tagCollection, userCollection } from "./mongodb";
import { terminologyMemoryCache } from "./types/user";
import { AlertView } from "./views/alert";
import { LoadingView } from "./views/loading";
import { exporter, getExporterAsPlainText } from "./plugins/opentelemetry";
import type { ObjectId } from "bson";
import type { OAuthClient } from "./lib/oauth";
import { createEmojiFromApplication } from "./lib/applications/emoji-icon";

const SystemEditInput = PSystemObject.omit({
  alterIds: true,
  tagIds: true,
  systemAutoproxy: true,
  createdAt: true,
  associatedUserId: true,
  systemOperationDM: true,
  subAccounts: true,
})
  .strict()
  .partial()
  .default({});
const app = new Hono();

app.use("/api/*", async (ctx, next) => {
  if (ctx.req.header("X-PluralBuddy-Api-Key") !== process.env.API_KEY)
    return ctx.json({ error: "invalid key" }, { status: 400 });

  const timeStart = new Date();

  await next();

  console.log(
    `${styleText("gray", "[API]")} ${ctx.req.method} ${ctx.req.path} ${styleText(ctx.res.status >= 400 ? "red" : "green", ctx.res.status.toString())} in ${new Date().getMilliseconds() - timeStart.getMilliseconds()}ms`,
  );
});
app.use(trimTrailingSlash());

export const clientRoutes = app
  .get("/api/stats", async ({ req, json }) => {
    return json(
      await (
        (client.cache as unknown as { statistic: BaseResource })
          .statistic as unknown as StatisticResource
      ).get("latest"),
    );
  })
  .get("/api/about-message-contents", async ({ json }) => {
    return json(
      client
        .t("en")
        .get()
        .ABOUT_PB.replace("%version%", String(build))
        .replace("%branch%", process.env.BRANCH ?? "unknown")
        .replace("%catjamming%", emojis.catjamming)
        .replace("%github%", emojis.github)
        .replace("%docs%", emojis.book)
        .replaceAll("%linein%", emojis.lineIn)
        .replace("%lineright%", emojis.lineRight)
        .replace("%command%", mentionCommand("pb;", "setup", true)),
    );
  })
  .post(
    "/api/commands",
    zValidator("json", z.object({ commandName: z.string() })),
    async ({ req, json }) => {
      const { commandName } = req.valid("json");

      return json({
        mention: mentionCommand("pb;", commandName, true),
        subcommands: loadedApplicationCommands.filter((v) => v.name.startsWith(`${commandName} `)),
      });
    },
  )
  .post(
    "/api/import-staging-reminder",
    zValidator("json", z.object({ importStageId: z.string() })),
    async ({ req, json }) => {
      const { importStageId } = req.valid("json");

      const appDb = mongoClient.db(process.env.WEBSITE_DB ?? ".");
      const importStageCollection = appDb.collection<ImportStage>("import-staging");
      const importStage = await importStageCollection.findOne({
        "webhook.id": importStageId,
      });

      if (!importStage) return json({ error: "No such import stage instance." }, { status: 400 });
      if (importStage.response === null)
        return json(
          { error: "Provided import stage hasn't been responded to yet." },
          { status: 400 },
        );

      const input = ImportStagingValidation(importStage.response.dataType).safeParse(
        importStage.response.data,
      );

      if (input.error) {
        return Response.json({ errors: input.error }, { status: 400 });
      }

      const translations = await getLanguageByUserId(importStage.originatingSystemId);

      client.interactions
        .editOriginal(importStage.webhook.token, {
          components: new LoadingView(translations).loadingViewLongTerm(),
          flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
        })
        .then(async (message) => {
          console.log(message);
          if (importStage.response === null) return;

          const system = await userCollection.findOne({
            userId: importStage.originatingSystemId,
          });
          const alters = await alterCollection.find({ systemId: system?.userId }).toArray();
          const tags = await tagCollection.find({ systemId: system?.userId }).toArray();
          let response = null;

          response = await importControllers[importStage.response.dataType]
            [
              importStage.importMode.replace("full-mode", "both").replace("delete", "deleteM") as
                | "both"
                | "add"
                | "replace"
                | "deleteM"
            ]({
              existing: {
                alters,
                tags,
                userId: importStage.originatingSystemId,
              },
              import: JSON.parse(importStage.response?.data ?? ""),
            })
            .catch((e) => console.error(e));

          client.interactions.editOriginal(importStage.webhook.token, {
            components: new AlertView(translations).successViewCustom(
              translations.SYSTEM_ADVANCED_IMPORT.replace(
                "{{ alter-count }}",
                String(response?.affected.alters ?? 0),
              ).replace("{{ tag-count }}", String(response?.affected.tags ?? 0)),
            ),
            flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
          });
        });

      await importStageCollection.deleteOne({
        "webhook.id": importStageId,
      });
      return json({ done: "Handed back off to the user." });
    },
  )
  .post(
    "/api/systems/operation",
    zValidator(
      "json",
      z.object({
        method: z.enum(["exchange", "next"]),
        changedOperation: SystemEditInput,
        oldSystem: PSystemObject.omit({
          subAccounts: true,
          systemAutoproxy: true,
        }),
      }),
    ),
    async ({ req, json }) => {
      const { method, changedOperation, oldSystem } = req.valid("json");
      const translations = await getLanguageByUserId(oldSystem.associatedUserId ?? "");

      console.log("notfying.?");

      createSystemOperation(
        { ...oldSystem, subAccounts: [], systemAutoproxy: [] },
        changedOperation,
        translations,
        method === "exchange" ? "api-exchange" : "api-web",
      );

      return json({ done: "User notified." });
    },
  )
  .get("/api/health", (c) =>
    c.json({
      about: `PluralBuddy ${build}`,
      routes: app.routes.filter((v) => !v.path.endsWith("*")).map((v) => v.path),
    }),
  )
  .post(
    "/api/system/dm/alter-warning",
    zValidator("json", z.object({ userId: z.string(), integrationId: z.string() })),
    async ({ req, json }) => {
      const appDb = mongoClient.db(process.env.WEBSITE_DB ?? "");
      const clients = appDb.collection<OAuthClient>("oauthClient");

      const userId = req.valid("json").userId;
      const alterCapDMs = mainDb.collection<{ userId: string; dmCount: number }>(
        "alter-cap/dm-count",
      );
      const { dmCount } = (await alterCapDMs.findOne({ userId })) ?? { dmCount: 0 };

      // Avoid sending too many DMs to one person to avoid spam; regardless of the amount of times they've recreated their system.
      // (since Discord blocks bots sending too many DMs :P)
      if (dmCount > 3) {
        return await json({ error: "too many dms have been sent to this person." }, 400);
      }

      await alterCapDMs.updateOne({ userId }, { $set: { dmCount: dmCount + 1 } }, { upsert: true });
      const translations = await getLanguageByUserId(userId ?? "");
      const application = await clients.findOne({ clientId: req.valid("json").integrationId });
      if (!application) {
        return await json({ error: "that integration doesn't exist." }, 400);
      }
      const emoji = await createEmojiFromApplication(application);

      await client.users.write(userId, {
        components: [
          ...new AlertView(translations).questionViewCustom(
            translations.ALTER_COUNT_WARNING.replace(
              "{{ maxAlterCount }}",
              maxAlterCount.toString(),
            ),
          ),
          new Container().setComponents(
            new TextDisplay().setContent(
              translations.WARNING_INITIATION.replace("{{ emoji }}", emoji.icon ?? "").replace(
                "{{ application_name }}",
                application.name,
              ),
            ),
          ).setColor(parseInt(emoji.majorityColor?.slice(1) ?? "FFFFFF", 16)),
        ],
        flags: MessageFlags.IsComponentsV2
      }).catch(() => {});

      await emoji.cleanUp();
      return await json({ message: "done." })
    },
  )
  .get("/metrics", async (c) => {
    const additionalMetrics = await getExporterAsPlainText();

    try {
      c.header("Content-Type", register.contentType);

      return c.text(`${await register.metrics()}\n${additionalMetrics}`);
    } catch (err) {
      c.status(500);
      return c.json({ error: "error while getting metrics" });
    }
  })
  .delete(
    "/api/cache",
    zValidator(
      "json",
      z.object({
        type: z.enum([
          "terminology",
          "statistic",
          "similarWebhookResource",
          "pguild",
          "i18n",
          "alterProxy",
        ]),
        key: z.string(),
      }),
    ),
    async (c) => {
      const { type, key } = c.req.valid("json");
      await client.cache[type].remove(key);

      if (type === "terminology") {
        delete terminologyMemoryCache[key];
      }

      return c.json({
        success: true,
      });
    },
  );

export default {
  port: 3030,
  fetch: app.fetch,
};
