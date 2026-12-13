/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { createBooleanOption, Middlewares, SubCommand } from "seyfert";
import { autocompleteAlters } from "@/lib/autocomplete-alters";
import { emojis } from "@/lib/emojis";
import { InteractionIdentifier } from "@/lib/interaction-ids";
import { alterCollection, userCollection } from "@/mongodb";
import { AlertView } from "@/views/alert";
import {
  ActionRow,
  Button,
  type CommandContext,
  createStringOption,
  Declare,
  Options,
} from "seyfert";
import { ApplicationIntegrationType, ButtonStyle, MessageFlags } from "seyfert/lib/types";

const options = {
  "alter-name": createStringOption({
    description: "The name of the alter to modify.",
    required: true,
    autocomplete: autocompleteAlters,
  }),
  y: createBooleanOption({
    description: "Skip warnings.",
    required: false,
  }),
};

@Declare({
  name: "delete",
  description: "Remove an alter",
  aliases: ["remove", "r"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
@Options(options)
export default class DeleteAlterCommand extends SubCommand {
  override async run(ctx: CommandContext<typeof options>) {
    await ctx.deferReply(true);
    const { "alter-name": alterName, y } = ctx.options;
    const systemId = ctx.author.id;
    const alter =
      ctx.contextAlter() ??
      (await (Number.isNaN(Number.parseInt(alterName))
        ? alterCollection.findOne({
            $and: [{ $or: [{ username: alterName }] }, { systemId }],
          })
        : alterCollection.findOne({
            $or: [{ username: alterName }, { alterId: Number(alterName) }],
            systemId,
          })));

    if (alter === null) {
      return await ctx.ephemeral(
        {
          components: new AlertView(await ctx.userTranslations()).errorView(
            "ERROR_ALTER_DOESNT_EXIST",
          ),
          flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
        },
        undefined,
        undefined,
        ctx,
      );
    }

    if (y) {
      await alterCollection.findOneAndDelete({
        $and: [{ alterId: alter.alterId }, { systemId: systemId }],
      });

      await userCollection.updateOne(
        { userId: ctx.author.id },
        { $pull: { "system.alterIds": Number(alter.alterId) } },
      );

      return await ctx.ephemeral(
        {
          components: [
            ...new AlertView(await ctx.userTranslations()).successView("ALTER_DELETION_FINISHED"),
            new ActionRow().setComponents(
              new Button()
                .setEmoji(emojis.undo)
                .setStyle(ButtonStyle.Secondary)
                .setLabel((await ctx.userTranslations()).PAGINATION_PREVIOUS_PAGE)
                .setCustomId(InteractionIdentifier.Systems.Configuration.GeneralTab.Index.create()),
            ),
          ],
          flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
        },
        undefined,
        undefined,
        ctx,
      );
    }

    return await ctx.ephemeral(
      {
        components: [
          ...new AlertView(await ctx.userTranslations()).questionViewCustom(
            (await ctx.userTranslations()).CONFIRMATION_ALTER_DELETION.replace(
              "%alter%",
              alter.username,
            ),
          ),

          new ActionRow().setComponents(
            new Button()
              .setEmoji(emojis.circleQuestionWhite)
              .setStyle(ButtonStyle.Primary)
              .setLabel((await ctx.userTranslations()).CONFIRMATION_SYSTEM_DELETION_BTN)
              .setCustomId(
                InteractionIdentifier.Systems.Configuration.Alters.RemoveAlterConfirm.create(
                  alter.alterId,
                ),
              ),
          ),
        ],
        flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
      },
      undefined,
      undefined,
      ctx,
    );
  }
}
