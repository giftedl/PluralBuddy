/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { type CommandContext, Declare, SubCommand } from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";
import { getSystemFeatures } from "@/lib/get-system-flags";
import { AlertView } from "@/views/alert";
import { SystemSettingsView } from "@/views/system-settings";

@Declare({
  name: "tags",
  description: "See system tags",
  aliases: ["tag"],

  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
export default class AlterListCommand extends SubCommand {
  override async run(ctx: CommandContext) {
    await ctx.deferReply(true);
    const user = await ctx.retrievePUser();

    if (user.system === undefined) {
      return await ctx.ephemeral(
        {
          components: new AlertView(await ctx.userTranslations()).errorView(
            "ERROR_SYSTEM_DOESNT_EXIST",
          ),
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
          ...(await new SystemSettingsView(
            await ctx.userTranslations(),
            getSystemFeatures(user.system)?.preferAccessiblity,
          ).tagsSettings(user.system)),
        ],
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      },
      undefined,
      undefined,
      ctx,
    );
  }
}
