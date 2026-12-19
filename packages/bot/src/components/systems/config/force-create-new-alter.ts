import { ComponentCommand, Container, MessageFlags, Separator, Spacing, TextDisplay, type ComponentContext } from "seyfert";
import { InteractionIdentifier } from "@/lib/interaction-ids";
import { alterCollection, mainDb, tagCollection, userCollection } from "@/mongodb";
import { AlertView } from "@/views/alert";
import { ObjectId } from "bson";
import { PAlterObject, PTagObject } from "plurography";
import type z from "zod";
import { getUserById, writeUserById } from "@/types/user";
import { writeBack } from "@/lib/pk-sync-engine";
import { getSpecificAutoProxy } from "@/lib/autoproxy-util";
import { not_empty } from "@/commands/systems/create-alter.command";
import { w } from "@/webhooks";
import { emojis } from "@/lib/emojis";

export default class ForceCreateNewAlter extends ComponentCommand {
  componentType = "Button" as const;

  override filter(context: ComponentContext<typeof this.componentType>) {
    return InteractionIdentifier.Systems.Configuration.ForceCreateNewAlter.startsWith(
      context.customId,
    );
  }

  override async run(ctx: ComponentContext<typeof this.componentType>) {
    const user = await ctx.retrievePUser();

    if (user.system === undefined) {
      return await ctx.interaction.update({
        components: new AlertView(await ctx.userTranslations()).errorView(
          "ERROR_SYSTEM_DOESNT_EXIST",
        ),
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      });
    }

    const tempAlters = mainDb.collection<{
      alter: z.ZodSafeParseSuccess<z.infer<typeof PAlterObject>>;
      assignableTag: z.infer<typeof PTagObject> | null;
      now: boolean;
      displayName: string;
      username: string;
      assign: string;
      pronouns: string;
      desc: string;
    }>("alter-cap/warning-alters");
    const id = InteractionIdentifier.Systems.Configuration.ForceCreateNewAlter.substring(
      ctx.customId,
    );
    // @ts-expect-error
    const result = await tempAlters.findOneAndDelete({ _id: new ObjectId(id[0]) });

    if (result === null) {
      return await ctx.interaction.update({
        components: new AlertView(await ctx.userTranslations()).errorView(
          "WARNING_EXPIRED",
        ),
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      });
    }

    const { alter, assignableTag, now, displayName, username, assign, pronouns, desc } = result;
    const server = await ctx.retrievePGuild()


    if (assignableTag !== null) {
      await tagCollection.updateOne(
        {
          tagId: assignableTag.tagId,
          systemId: ctx.author.id,
        },
        {
          $push: {
            associatedAlters: String(alter.data.alterId),
          },
        },
      );
    }

    await writeUserById(user.system.associatedUserId, {
      ...(await getUserById(user.system.associatedUserId)),
      system: {
        ...user.system,
        alterIds: [...user.system.alterIds, alter.data.alterId],
      },
    });

    await alterCollection.insertOne(alter.data);
    writeBack({
      type: "create-alter",
      id: String(alter.data.alterId),
      change: { ...alter.data, userId: ctx.author.id },
      syncConfig: user.syncConfiguration,
    });

    const successMessage = async (done: boolean) =>
      await ctx.interaction.update({
        components: [
          ...new AlertView(await ctx.userTranslations()).successViewCustom(
            `${(await ctx.userTranslations()).CREATE_NEW_ALTER_DONE.replace(
              "%prefix%",
              server.prefixes[0] ?? "/",
            ).replace("%alter_id%", alter.data.username)}
                    `,
          ),
          new Container()
            .setColor("#1190FF")
            .setComponents(
              new TextDisplay().setContent((await ctx.userTranslations()).CREATE_NEW_ALTER_ADD),
              new Separator().setSpacing(Spacing.Large),
              new TextDisplay().setContent(
                not_empty(
                  [
                    (displayName ?? username) !== username
                      ? `> - ${(await ctx.userTranslations()).CREATE_NEW_ALTER_DISPLAY_NAME.replace("{{ dn }}", displayName ?? username)}`
                      : "",
                    pronouns !== null
                      ? `> - ${(await ctx.userTranslations()).CREATE_NEW_ALTER_PRONOUNS.replace("{{ pronouns }}", pronouns)}`
                      : "",
                    desc !== null
                      ? `> - ${(await ctx.userTranslations()).CREATE_NEW_ALTER_DESC.replace("{{ description }}", desc.replaceAll("\n", "\n  >   - "))}`
                      : "",
                    assignableTag === null && assign !== null
                      ? `> - ${emojis.x} ${(await ctx.userTranslations()).NO_SUCH_TAG_CANT_ASSIGN}`
                      : "",
                    assignableTag !== null && assign !== null
                      ? `> - ${(await ctx.userTranslations()).CREATE_NEW_ALTER_ASSIGN.replace("{{ tag }}", assignableTag.tagFriendlyName)}`
                      : "",
                    now === true
                      ? `> - ${!done ? `${emojis.loading}  ` : ""}${(await ctx.userTranslations()).CREATE_NEW_ALTER_NOW}`
                      : "",
                  ]
                    .filter((v) => v !== "")
                    .join("\n"),
                ),
              ),
            ),
        ],
      });

    await successMessage(false);

    if (now === true) {
      const ap = getSpecificAutoProxy(user.system, ctx.guildId ?? "@global");

      if (ap !== null) {
        await userCollection.updateOne(
          { userId: user.system.associatedUserId },
          {
            $set: {
              "system.systemAutoproxy.$[serverEntry].autoproxyAlter": alter.data.alterId.toString(),
            },
          },
          {
            arrayFilters: [{ "serverEntry.serverId": ctx.guildId ?? "@global" }],
          },
        );
      } else {
        await userCollection.updateOne(
          { userId: user.system.associatedUserId },
          {
            $push: {
              "system.systemAutoproxy": {
                autoproxyMode: "latch",
                autoproxyAlter: String(alter.data.alterId),
                serverId: ctx.guildId ?? "@global",
                lastLatchTimestamp: new Date(),
              },
            },
          },
        );
      }

      await successMessage(true);
    }

    w(ctx.author.id, "alter.create", {
      userId: ctx.author.id,
      type: "alter.create",
      alter: alter.data,
    });
  }
}
