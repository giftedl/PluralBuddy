import { client } from "@/index";
import { getOAuthConsents } from "../oauth";
import type { ApplicationEmoji } from "seyfert";
import sharp from "sharp";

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
        return v.metadata?.openWithSystemReplacement !== undefined;
      case "alters":
        return v.metadata?.openWithAlterReplacement !== undefined;
      case "tags":
        return v.metadata?.openWithTagReplacement !== undefined;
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
        url: typeUrl ?? "https://example.com"
      };
    }),
  );
}
