import { PSystemObject } from "plurography";
import z from "zod";

export const KtAdjustedSystem = PSystemObject.extend({
  alterIds: z.string().array()
});
