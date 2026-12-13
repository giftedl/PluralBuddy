import { client } from "@/index";
import { getColor } from "colorthief";
import type { ApplicationEmoji } from "seyfert";
import sharp from "sharp";

export async function createEmojiFromApplication(application: { icon?: string | undefined, clientId: string }) {
  let possibleEmoji: ApplicationEmoji | null = null;
  let majorityColor: string | null = null;
  if (
    application.icon &&
    (application.icon.startsWith("https://img.pbc.giftedly.dev/") ||
      application.icon.startsWith("https://img.pb.giftedly.dev/"))
  ) {
    const imageData = await fetch(application.icon).then((v) => v.arrayBuffer());
    majorityColor = (await getColor(imageData))?.hex() ?? null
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

  return {
    cleanUp: async () => await possibleEmoji?.delete(),
    icon: possibleEmoji ? possibleEmoji.toString() : null,
    majorityColor
  };
}
