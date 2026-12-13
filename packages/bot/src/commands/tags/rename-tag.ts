/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */ /**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */ /**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import {
  type CommandContext,
  Container,
  createBooleanOption,
  createStringOption,
  Declare,
  Options,
  SubCommand,
  TextDisplay,
} from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";
import { autocompleteAlters } from "@/lib/autocomplete-alters";
import { autocompleteTags } from "@/lib/autocomplete-tags";
import { writeBack } from "@/lib/pk-sync-engine";
import { alterCollection, tagCollection } from "@/mongodb";
import { AlertView } from "@/views/alert";
import { w } from "@/webhooks";

const options = {
  "tag-name": createStringOption({
    description: "The name of the tag to modify.",
    required: true,
    autocomplete: autocompleteTags,
  }),
  "tag-display-name": createStringOption({
    description: "The new display name for the tag.",
    max_length: 2000,
  }),
};

@Declare({
  name: "rename",
  description: "Edit the display name of a tag",
  aliases: ["rn", "r"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
@Options(options)
export default class EditTagDisplayNameCommand extends SubCommand {
  override async run(ctx: CommandContext<typeof options>) {
    await ctx.deferReply(true);
    const { "tag-name": tagName, "tag-display-name": tagFriendlyName } = ctx.options;

    const systemId = ctx.author.id;
    const query = Number.isNaN(Number.parseInt(tagName))
      ? tagCollection.findOne({ $or: [{ tagFriendlyName: tagName }], systemId })
      : tagCollection.findOne({
          $or: [{ tagFriendlyName: tagName }, { tagId: tagName }],
          systemId,
        });
    const tag = await query;

    if (tag === null) {
      return await ctx.ephemeral(
        {
          components: new AlertView(await ctx.userTranslations()).errorView(
            "ERROR_TAG_DOESNT_EXIST",
          ),
          flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
        },
        undefined,
        undefined,
        ctx,
      );
    }

    if (tagFriendlyName === undefined) {
      return await ctx.ephemeral(
        {
          components: [
            new Container().setComponents(
              new TextDisplay().setContent(`\`\`\`
${tag.tagFriendlyName ?? "⛔ Your tag has no display name."}
\`\`\``),
            ),
          ],
          flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
        },
        true,
        undefined,
        ctx,
      );
    }

    await tagCollection.updateOne({ tagId: tag.tagId }, { $set: { tagFriendlyName } });

    w(ctx.author.id, "tag.update", {
      type: "tag.update",
      tag: {
        ...tag,
        tagFriendlyName,
      },
    });

    if (tag.fields["@/converter/pk"])
      writeBack({
        type: "tag",
        id: tag.fields["@/converter/pk"],
        change: {
          tagFriendlyName,
        },
        syncConfig: (await ctx.retrievePUser()).syncConfiguration,
      });

    return await ctx.editResponse({
      components: [
        ...new AlertView(await ctx.userTranslations()).successViewCustom(
          (await ctx.userTranslations()).TAG_RENAME_SUCCESS.replace("%tag%", tag.tagFriendlyName),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
