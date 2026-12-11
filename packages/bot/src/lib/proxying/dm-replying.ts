import type { PUser } from "plurography";
import { ActionRow, Button, Container, type Message, Section, TextDisplay } from "seyfert";
import { ButtonStyle, MessageFlags, PermissionFlagsBits } from "seyfert/lib/types";
import { client } from "@/index";
import { messagesCollection, userCollection } from "@/mongodb";
import { InteractionIdentifier } from "../interaction-ids";

/** initial message ID -> user */
export const cacheSystemMap: Record<string, PUser> = {};

export async function handleDMReply(message: Message) {
  if (!message.guildId) return;
  if (!message.messageReference) return;

  const messageObj = await messagesCollection.findOne({
    messageId: message.messageReference.messageId,
  });

  if (!messageObj) return;
  if (messageObj.systemId === message.user.id) return;

  const authorObj = await userCollection.findOne({
    userId: messageObj.systemId,
  });
  if (authorObj) cacheSystemMap[message.id as string] = authorObj;
  const authorMember = await client.members
    .fetch(message.guildId, messageObj.systemId)
    .catch(() => null);

  if (!authorMember || !((authorObj?.nudging ?? { dmReply: false }).dmReply ?? false)) return;
  if (
    (
      (authorObj?.nudging ?? { blockedUsers: [] as string[] }).blockedUsers ?? ([] as string[])
    ).includes(message.author.id)
  )
    return;

  const memberPerms = await client.channels.memberPermissions(
    message.channelId,
    authorMember,
    true,
  );

  console.log(memberPerms)

  if (!memberPerms.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]))
    return;

  try {
    await authorMember
      .write({
        content: `@${message.author.username}: ${message.content}`,
        components: [
          new ActionRow().setComponents(
            new Button()
              .setStyle(ButtonStyle.Danger)
              .setLabel("Disable replies")
              .setCustomId(InteractionIdentifier.Nudge.ToggleServerReplies.create("true")),
			new Button()
			.setStyle(ButtonStyle.Link)
			.setLabel(`Jump to ${(await message.guild())?.name}`)
			.setURL(`https://discord.com/channels/${message.guildId}/${message.channelId}/${message.id}`),
			new Button()
			.setStyle(ButtonStyle.Link)
			.setLabel("Jump to reply")
			.setURL(`https://discord.com/channels/${message.guildId}/${message.channelId}/${messageObj.messageId}`),
          ),
        ],
        allowed_mentions: { parse: [] },
      })
      .catch(() => null);
  } catch (e) {console.warn(e)}
}
