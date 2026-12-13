/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { Command, AutoLoad, Declare, ApplicationIntegrationType } from "seyfert";

@Declare({
  name: "edit-tag",
  description: "tag command",
  aliases: ["et"],
  contexts: ["BotDM", "Guild", "PrivateChannel"],
  integrationTypes: [
    ApplicationIntegrationType.GuildInstall,
    ApplicationIntegrationType.UserInstall,
  ],
})
@AutoLoad()
export default class EditTagRootCommand extends Command {}
