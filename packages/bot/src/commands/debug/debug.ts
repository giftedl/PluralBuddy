/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { Command, AutoLoad, Declare, CommandContext } from "seyfert";

@Declare({
    name: "debug",
    description: "debug command",
    aliases: ["d"],
    contexts: ["BotDM", "Guild"],
})
@AutoLoad()
export default class DebugCommand extends Command {}
