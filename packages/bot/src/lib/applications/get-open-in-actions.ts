import { client } from "@/index";
import { getOAuthConsents } from "../oauth";
import {
  ActionRow,
  Button,
  ButtonStyle,
  StringSelectMenu,
  StringSelectOption,
  type ApplicationEmoji,
  type DefaultLocale,
} from "seyfert";
import sharp from "sharp";
import { InteractionIdentifier } from "../interaction-ids";
import { createEmojiFromApplication } from "./emoji-icon";

export async function getOpenInActions({
  userId,
  type,
}: {
  userId: string;
  type: "system" | "alters" | "tags";
}) {
  const oauthConsents = await getOAuthConsents(userId);
  const applicableConsents = oauthConsents.filter((v) => {
    if (!v.metadata) return false;

    switch (type) {
      case "system":
        return (
          v.metadata?.openWithSystemReplacement !== null &&
          v.metadata?.openWithSystemReplacement !== undefined
        );
      case "alters":
        return (
          v.metadata?.openWithAlterReplacement !== null &&
          v.metadata?.openWithAlterReplacement !== undefined
        );
      case "tags":
        return (
          v.metadata?.openWithTagReplacement !== null &&
          v.metadata?.openWithTagReplacement !== undefined
        );
    }
  });

  return await Promise.all(
    applicableConsents.map(async (application) => {

      const typeUrl =
        type === "system"
          ? application.metadata?.openWithSystemReplacement
          : type === "alters"
            ? application.metadata?.openWithAlterReplacement
            : type === "tags"
              ? application.metadata?.openWithTagReplacement
              : undefined;

      return {
        ...await createEmojiFromApplication(application),
        name: application.name,
        url: typeUrl ?? "https://example.com",
        id: application.clientId,
      };
    }),
  );
}

type OpenInComponents = {
  userId: string;
  translations: DefaultLocale;
} & (
  | {
      type: "system";
    }
  | {
      type: "alters";
      alterId: string;
      integrationField: Record<string, string>;
    }
  | {
      type: "tags";
      tagId: string;
      integrationField: Record<string, string>;
    }
);

export async function getOpenInComponents({
  userId,
  type,
  translations,
  ...rest
}: OpenInComponents) {
  const contextMenuActions = await getOpenInActions({ userId, type });
  const contents =
    contextMenuActions.filter(
      (v) => !v.url.includes("%s") && !("integrationField" in rest && rest.integrationField[v.id]),
    ).length <= 3
      ? await Promise.all(
          contextMenuActions.map(async (v) =>
            new Button()
              .setStyle(ButtonStyle.Link)
              .setLabel(translations.OPEN_IN_BTN.replace("{{ name }}", v.name ?? ""))
              .setEmoji(v.icon ?? "")
              .setURL(
                v.url
                  .replaceAll("%i", userId)
                  .replaceAll(
                    "%e",
                    "alterId" in rest ? rest.alterId : "tagId" in rest ? rest.tagId : "%e",
                  )
                  .replaceAll(
                    "%s",
                    "integrationField" in rest ? (rest.integrationField[v.id] ?? "%s") : "%s",
                  ),
              ),
          ),
        )
      : [
          new StringSelectMenu()
            .setCustomId(InteractionIdentifier.Systems.OpenWith.create())
            .setOptions(
              (
                await Promise.all(
                  contextMenuActions.map(async (v) => {
                    const opt = new StringSelectOption()
                      .setLabel(v.name ?? "?")
                      .setDescription(translations.SYSTEM_OPEN_IN)
                      .setValue(
                        `${v.name}/${v.url
                          .replaceAll("%i", userId)
                          .replaceAll(
                            "%e",
                            "alterId" in rest ? rest.alterId : "tagId" in rest ? rest.tagId : "%e",
                          )
                          .replaceAll(
                            "%s",
                            "integrationField" in rest
                              ? (rest.integrationField[v.id] ?? "%s")
                              : "%s",
                          )}`,
                      );
                    if (v.icon) return opt.setEmoji(v.icon);
                    return opt;
                  }),
                )
              ).slice(0, 25),
            ),
        ];

  setTimeout(() => {
    contextMenuActions.forEach((app) => app.cleanUp());
  }, 1000);
  if (contents.length === 0) return [];

  return [new ActionRow().setComponents(contents)];
}
