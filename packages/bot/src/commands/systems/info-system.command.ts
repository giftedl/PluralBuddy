/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */
import {
  Declare,
  Options,
  type CommandContext,
  SubCommand,
  createBooleanOption,
  SelectMenu,
  StringSelectMenu,
  ActionRow,
  StringSelectOption,
  Button,
} from "seyfert";
import { ApplicationIntegrationType, ButtonStyle, MessageFlags } from "seyfert/lib/types";
import { SystemView } from "@/views/system";
import { AlertView } from "@/views/alert";
import { getOpenInActions, getOpenInComponents } from "@/lib/applications/get-open-in-actions";
import { InteractionIdentifier } from "@/lib/interaction-ids";

const options = {
  public: createBooleanOption({
    description: "Do you want to expose this publicly? (non-ephemeral)",
    flag: true,
  }),
};

@Declare({
  name: "info",
  description: "Get information about the system",
  aliases: ["i"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
@Options(options)
export default class SystemInfoCommand extends SubCommand {
  override async run(ctx: CommandContext<typeof options>) {
    const isEphemeral = ctx.options.public !== true;
    await ctx.deferReply(isEphemeral);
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

    return ctx.ephemeral(
      {
        components: [
          ...new SystemView(await ctx.userTranslations()).systemProfileView(
            user.system,

            user.system.associatedUserId !== ctx.author.id,
          ),
          ...new SystemView(await ctx.userTranslations()).systemConfigureButton(user.system),
          ...(await getOpenInComponents({
            userId: ctx.author.id,
            type: "system",
            translations: await ctx.userTranslations(),
          })),
        ],
        flags:
          MessageFlags.IsComponentsV2 + (ctx.options.public !== true ? MessageFlags.Ephemeral : 0),

        allowed_mentions: { parse: [] },
      },
      true,
      undefined,
      ctx,
    );
  }
}
