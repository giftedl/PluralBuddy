/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { createSystemOperation } from "@/lib/system-operation";
import { AlertView } from "@/views/alert";
import { type CommandContext, Declare, SubCommand } from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";

@Declare({
  name: "toggle",
  description: "Disable/enable the system from proxying.",
  aliases: ["d"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
export default class DisableSystemCommand extends SubCommand {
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

    await createSystemOperation(
      user.system,
      { disabled: !user.system.disabled },
      await ctx.userTranslations(),
      "discord",
    );

    return await ctx.editResponse({
      flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
      components: new AlertView(await ctx.userTranslations()).successView(
        user.system.disabled ? "ENABLED_SYSTEM" : "DISABLED_SYSTEM",
      ),
    });
  }
}
