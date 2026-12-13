/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import z from "zod";
import { PAutoProxyObj } from "./auto-proxy";

export const maxAlterCount = 5000;
export const warnAlterCount = 3000;

const publicDescription = `This is a bitwise operation-based number which determines the protection flags that are public. By default, everything on PluralBuddy is private.

| Public Flag     | Value                   | Description |
|-----------------|-------------------------|-------------|
| NAME            | \`1\` \`(1 << 0)\`      | Allows external users to see system name. |
| DISPLAY_TAG     | \`2\` \`(1 << 1)\`      | Allows external users to see system display tag. |
| DESCRIPTION     | \`4\` \`(1 << 2)\`      | Allows external users to see system description. |
| AVATAR          | \`8\` \`(1 << 3)\`      | Allows external users to see system avatar. |
| BANNER          | \`16\` \`(1 << 4)\`     | Allows external users to see system banner. |
| PRONOUNS        | \`32\` \`(1 << 5)\`     | Allows external users to see system pronouns. |
| ALTERS          | \`64\` \`(1 << 6)\`     | Allows external users to see alters inside of the system. |
| TAGS            | \`128\` \`(1 << 7)\`    | Allows external users to see tags inside of the system. |`;

const flagDescription = `This is a bitwise operation-based number which determines certain system settings.

| Public Flag              | Value                   | Description |
|--------------------------|-------------------------|-------------|
| KEEP_PROXY_TAGS          | \`1\` \`(1 << 0)\`      | All messages sent in the system will maintain their proxy tags. |
| KEEP_PRONOUNS            | \`2\` \`(1 << 1)\`      | Pronouns will be shown in the webhook name of the proxying. |
| NO_TYPING_STATUS         | \`4\` \`(1 << 2)\`      | Typing status from the bot wont be displayed. |
| PREFER_ACCESSIBLITY      | \`8\` \`(1 << 3)\`      | Prefer accessiblity in menus for this system. |
| LEFT_SIDED_TAG           | \`16\` \`(1 << 4)\`     | Display tags will be displayed on the left side of the webhook. |
| CASE_INSENSITIVE_PROXIES | \`32\` \`(1 << 5)\`     | Proxy tags when proxying will be matched case insensitively. |
| PUBLIC_DEFAULT           | \`64\` \`(1 << 6)\`     | All new objects in the system will automatically be created publicly. |`;

const tagMapDescription = `This is a map that shows the association between a Discord server ID and a custom display tag.

\`\`\`js
{ 
  "1444187699924963350": "string"
}
\`\`\``;

export enum SystemProtectionFlags {
	NAME = 1 << 0,
	DISPLAY_TAG = 1 << 1,
	DESCRIPTION = 1 << 2,
	AVATAR = 1 << 3,
	BANNER = 1 << 4,
	PRONOUNS = 1 << 5,
	ALTERS = 1 << 6,
	TAGS = 1 << 7,
}

export enum SystemFlags {
	KEEP_PROXY_TAGS = 1 << 0,
	INCLUDE_PRONOUNS = 1 << 1,
	NO_TYPING_STATUS = 1 << 2,
	PREFER_ACCESSIBLITY = 1 << 3,
	LEFT_SIDED_TAG = 1 << 4,
	CASE_INSENSITIVE_PROXIES = 1 << 5,
	PUBLIC_DEFAULT = 1 << 6
}

export const PSystemObject = z
	.object({
		associatedUserId: z.string(),

		systemName: z.string().max(100).min(1),
		systemDisplayTag: z.string().optional().nullable(),
		displayTagMap: z
			.record(z.string(), z.string())
			.default({})
			.meta({
				description: tagMapDescription,
				example: {
					"1444187699924963350": "string",
				},
			}),
		systemDescription: z.string().max(4000).optional().nullable(),
		systemAvatar: z.string().optional().nullable(),
		systemBanner: z.string().optional().nullable(),
		systemPronouns: z.string().optional().nullable(),

		nicknameFormat: z.string().optional().nullable(),

		alterIds: z.array(z.number()).max(maxAlterCount).default([]),
		tagIds: z.array(z.string()).max(500).default([]),
		createdAt: z.coerce.date(),

		systemAutoproxy: z.array(PAutoProxyObj),
		systemOperationDM: z.boolean().default(true),

		latchExpiration: z.number().min(0).max(36000000).optional(),

		public: z.number().nonnegative().meta({ description: publicDescription }),
		flags: z
			.number()
			.nonnegative()
			.meta({ description: flagDescription })
			.default(0),
		disabledGuilds: z.string().array().optional().default([]),

		/** WIP */
		subAccounts: z.array(z.string()).default([]).optional(),
		disabled: z.boolean().default(false),
	})
	.meta({ id: "PSystem" });

export type PSystem = z.infer<typeof PSystemObject>;
