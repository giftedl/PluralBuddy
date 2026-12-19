import { InteractionIdentifier } from "@/lib/interaction-ids";
import { ActionRow, Button, ButtonStyle, ComponentCommand, ComponentContext, ComponentType, Container, MessageFlags, TextDisplay } from "seyfert";
import { MessageActionRowComponent } from "seyfert/lib/components/ActionRow";

export default class OpenInSelect extends ComponentCommand {
  componentType = "StringSelect" as const;

  override filter(ctx: ComponentContext<typeof this.componentType>) {
    return InteractionIdentifier.Systems.OpenWith.equals(ctx.customId);
  }

  async run(ctx: ComponentContext<typeof this.componentType>) {
    const option = ctx.interaction.values[0];
    // @ts-expect-error
    await ctx.update({ components: ctx.message.components.map(v => {
      if (v instanceof MessageActionRowComponent) {
        v.data.components = v.data.components.map(v => {
          if (v.type === ComponentType.StringSelect) {
            v.options = v.options.map(c => ({...c, emoji: undefined}))
          }

          return v;
        })
      }
      return v;
    }), allowed_mentions: { parse: [] } });

    const [name, ...url] = (option ?? "").split("/");

    await ctx.interaction.followup({
      components: [
        new Container().setComponents(
          new TextDisplay().setContent(
            (await ctx.userTranslations()).OPEN_IN_TEXT.replace("{{ name }}", name ?? ""),
          ),
          new ActionRow().setComponents(
            new Button()
                .setStyle(ButtonStyle.Link)
                .setLabel((await ctx.userTranslations()).OPEN_IN_BTN.replace("{{ name }}", name ?? ""),)
                .setURL(url.join("/")),
          )
        ),
      ],
      flags: MessageFlags.IsComponentsV2 + MessageFlags.Ephemeral,
    });
  }
}
