import { createSystemOperation } from "@/lib/system-operation";
import { AlertView } from "@/views/alert";
import { SystemSettingsView } from "@/views/system-settings";
import { type CommandContext, createStringOption, Declare, Options, SubCommand } from "seyfert";
import { ApplicationIntegrationType, MessageFlags } from "seyfert/lib/types";

const options = {
  "new-nickname-format": createStringOption({
    description:
      'Where "%username%" is your alter username & "%display%" is your alter display name.',
    min_length: 1,
    max_length: 40,
    required: true,
  }),
};

@Declare({
  name: "nickname-format",
  description: "Set the nickname format of the system",
  aliases: ["nick", "n", "nf"],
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
    const { "new-nickname-format": newNicknameFormat } = ctx.options;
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
        nicknameFormat: newNicknameFormat as string,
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
        (await ctx.userTranslations()).SYSTEM_SET_NAME.replace("%name%", newNicknameFormat),
      ),
      flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
    });
  }
}
