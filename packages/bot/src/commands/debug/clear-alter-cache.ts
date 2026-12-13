import { client } from "@/index";
import { AlertView } from "@/views/alert";
import { CommandContext, Declare, MessageFlags, SubCommand } from "seyfert";

@Declare({
  name: "clear-alter-cache",
  description: "Clears proxy cache from all alters in the system",
  aliases: ["clear-alter", "clear-cache", "cc"],
  contexts: ["BotDM", "Guild"],
})
export default class EditAlterDisplayNameCommand extends SubCommand {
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

    // console.log(client.cache.alterProxy.values().length)
    await Promise.all(user.system.alterIds.map(async v => await client.cache.alterProxy.remove(v.toString())))

    return await ctx.editResponse({
        components: [
            ...new AlertView(await ctx.userTranslations()).successView("WARNING_RESPONSE")
        ],
        flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral
    })
  }
}
