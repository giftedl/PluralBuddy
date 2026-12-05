import { createSystemOperation } from "@/lib/system-operation";
import { AlertView } from "@/views/alert";
import { SystemSettingsView } from "@/views/system-settings";
import { type CommandContext, createStringOption, Declare, Options, SubCommand } from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";

const options = {
  "new-pronouns": createStringOption({
    description: "The new pronouns to set for the system",
    max_length: 100,
  }),
};

@Declare({
  name: "pronouns",
  description: "Set the pronouns of the system",
  aliases: ["pn"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
@Options(options)
export default class NameSetSystemCommand extends SubCommand {
  override async run(ctx: CommandContext<typeof options>) {
    await ctx.deferReply(true);
    const { "new-pronouns": newSystemPronouns } = ctx.options;
    const user = await ctx.retrievePUser();

    if (user.system === undefined) {
      return await ctx.editResponse({
        components: new AlertView(await ctx.userTranslations()).errorView(
          "ERROR_SYSTEM_DOESNT_EXIST",
        ),
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      });
    }

    const updatedSystem = await createSystemOperation(
      user.system,
      {
        systemPronouns: (newSystemPronouns as string) ?? null,
      },
      await ctx.userTranslations(),
      "discord",
    );

    if (updatedSystem === undefined) {
      return await ctx.editResponse({
        components: new AlertView(await ctx.userTranslations()).errorView(
          "ERROR_SYSTEM_DOESNT_EXIST",
        ),
        flags: MessageFlags.Ephemeral + MessageFlags.IsComponentsV2,
      });
    }

    await ctx.editResponse({
      components: new AlertView(await ctx.userTranslations()).successViewCustom(
        (await ctx.userTranslations()).SYSTEM_SET_PRONOUNS.replace(
          "%pronouns%",
          newSystemPronouns ?? "_Unset_",
        ),
      ),
      flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
    });
  }
}
