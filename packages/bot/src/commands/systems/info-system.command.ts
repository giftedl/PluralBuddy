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
import { getOpenInActions } from "@/lib/applications/get-open-in-actions";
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

    const contextMenuActions = await getOpenInActions({ userId: ctx.author.id, type: "system" });

    setTimeout(() => {
      contextMenuActions.forEach((app) => app.cleanUp());
    }, 1000);

    return ctx.ephemeral(
      {
        components: [
          ...new SystemView(await ctx.userTranslations()).systemProfileView(
            user.system,

            user.system.associatedUserId !== ctx.author.id,
          ),
          ...new SystemView(await ctx.userTranslations()).systemConfigureButton(user.system),
          new ActionRow().setComponents(
            contextMenuActions.length <= 3
              ? await Promise.all(
                  contextMenuActions.map(async (v) =>
                    new Button()
                      .setStyle(ButtonStyle.Link)
                      .setLabel(
                        (await ctx.userTranslations()).OPEN_IN_BTN.replace(
                          "{{ name }}",
                          v.name ?? "",
                        ),
                      )
                      .setEmoji(v.icon ?? "")
                      .setURL(v.url.replaceAll("%i", ctx.author.id)),
                  ),
                )
              : [
                  new StringSelectMenu()
                    .setCustomId(InteractionIdentifier.Systems.OpenWith.create())
                    .setOptions(
                      await Promise.all(
                        contextMenuActions.map(async (v) => {
                          const opt = new StringSelectOption()
                            .setLabel(v.name ?? "?")
                            .setDescription((await ctx.userTranslations()).SYSTEM_OPEN_IN)
                            .setValue(`${v.name}/${v.url.replaceAll("%i", ctx.author.id)}`);
                          if (v.icon) return opt.setEmoji(v.icon);
                          return opt;
                        }),
                      ),
                    ),
                ],
          ),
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
