import { ApplicationIntegrationType, AutoLoad, Command, type CommandContext, Declare } from "seyfert";

@Declare({
  name: "sync",
  description: "sync command",
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
// Being in the same folder with @AutoLoad() you can save this step
@AutoLoad()
export default class SyncCommand extends Command {
  override async run(ctx: CommandContext) {}
}
