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
      let possibleEmoji: ApplicationEmoji | null = null;

      if (
        application.icon &&
        (application.icon.startsWith("https://img.pbc.giftedly.dev/") ||
          application.icon.startsWith("https://img.pb.giftedly.dev/"))
      ) {
        const imageData = await fetch(application.icon).then((v) => v.arrayBuffer());
        const mask = Buffer.from(
          `<svg xmlns='http://www.w3.org/2000/svg'><rect x="0" y="0" width="512" height="512" rx="999" ry="999" /></svg>`,
        );
        const image = sharp(imageData);
        const resizedImage = await image
          .resize(512, 512, { fit: "cover" })
          .png()
          .composite([
            {
              input: mask,
              blend: "dest-in",
            },
          ])
          .toBuffer();

        possibleEmoji = await client.applications.createEmoji({
          name: `client__${application.clientId}`,
          image: {
            type: "buffer",
            data: resizedImage,
          },
        });
      }

      const typeUrl =
        type === "system"
          ? application.metadata?.openWithSystemReplacement
          : type === "alters"
            ? application.metadata?.openWithAlterReplacement
            : type === "tags"
              ? application.metadata?.openWithTagReplacement
              : undefined;

      return {
        cleanUp: async () => await possibleEmoji?.delete(),
        icon: possibleEmoji ? possibleEmoji.toString() : null,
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
