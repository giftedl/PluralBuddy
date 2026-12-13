import { createOAuthFunction } from "@/server/wrapper";
import { maxAlterCount } from "plurography";
import { warnAlterCount } from "plurography";
import { ZodType } from "zod";

export const GET = createOAuthFunction<{ user: string }, ZodType>(
  {
    scopes: ["system:read", "system:admin"],
    mustMatchOAuth: true,
  },
  async (ctx) => {
    return ctx.respond({
      maxAlterCount: maxAlterCount,
      warnAlterCount: warnAlterCount,
    });
  },
);
