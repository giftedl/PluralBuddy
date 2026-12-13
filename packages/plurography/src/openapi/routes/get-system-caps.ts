import { maxAlterCount, PSystemObject, warnAlterCount } from "../../pluralbuddy/system";
import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { UnmatchedOAuthSchema, UnauthorizedSchema } from "../utils";
import z from "zod";

export const register = (registry: OpenAPIRegistry) =>
  registry.registerPath({
    method: "get",
    path: "/v1/users/{user}/system/counts",
    summary: "Get PluralBuddy system limits",
    description:
      "Get the maximum amount of alters a system can hold. `{user}` can be `@me` to target the current OAuth user.",
    security: [{ oAuth2: ["system:read"] }],
    parameters: [
      {
        name: "user",
        in: "path",
        required: true,
        description:
          "`{user}` is a Discord user Snowflake, or `@me`, referencing the current OAuth user.",
        schema: {
          type: "string",
        },
      },
    ],
    responses: {
      "200": {
        description: "Success response. Response with the message.",
        content: {
          "application/json": {
            schema: z.object({
              maxAlterCount: z
                .number()
                .default(maxAlterCount)
                .meta({ description: "The absoulute maximum of alters a system can hold." }),
              warnAlterCount: z
                .number()
                .meta({
                  description:
                    "Gets the amount of alters a system can hold before the user gets a DM that they may run into issues with this many alters.",
                })
                .default(warnAlterCount),
            }),
          },
        },
      },
      "400": {
        description: "@me is the only allowed user for this endpoint.",
        content: {
          "application/json": {
            schema: UnmatchedOAuthSchema,
          },
        },
      },
      "401": {
        description: "Not properly authenticated.",
        content: {
          "application/json": {
            schema: UnauthorizedSchema,
          },
        },
      },
    },
  });
