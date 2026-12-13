/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { type CommandContext, Declare, SubCommand } from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";
import { getSystemFeatures } from "@/lib/get-system-flags";
import { AlertView } from "@/views/alert";
import { SystemSettingsView } from "@/views/system-settings";

@Declare({
  name: "config",
  description: "Configure the system",
  aliases: ["configure", "c", "s", "settings"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
export default class SystemConfigCommand extends SubCommand {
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
          ...new SystemSettingsView(
            await ctx.userTranslations(),
            getSystemFeatures(user.system)?.preferAccessiblity,
          ).topView("general", user.system.associatedUserId),
          ...(await new SystemSettingsView(
            await ctx.userTranslations(),
            getSystemFeatures(user.system)?.preferAccessiblity,
          ).generalSettings(user.system, ctx.guildId, 1)),
        ],
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      },
      undefined,
      undefined,
      ctx,
    );
  }
}
