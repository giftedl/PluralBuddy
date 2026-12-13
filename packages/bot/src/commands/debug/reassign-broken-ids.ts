import { client } from "@/index";
import { alterCollection, tagCollection, userCollection } from "@/mongodb";
import { AlertView } from "@/views/alert";
import { CommandContext, Declare, MessageFlags, SubCommand } from "seyfert";

@Declare({
  name: "reassign-broken-ids",
  description: "Reassigns the alterIds and tagIds array in your system. Run this on request of support.",
  aliases: ["reassign-broken", "rb"],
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

    const alters = await alterCollection.find({ systemId: ctx.author.id }).toArray()
    const tags = await tagCollection.find({ systemId: ctx.author.id }).toArray()
    
    await userCollection.updateOne(
      { userId: ctx.author.id },
      {
        $set: {
          "system.alterIds": alters.map((v) => v.alterId),
          "system.tagIds": tags.map((v) => v.tagId),
        },
      },
    );

    return await ctx.editResponse({
        components: [
            ...new AlertView(await ctx.userTranslations()).successView("WARNING_RESPONSE")
        ],
        flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral
    })
  }
}
