import type z from "zod";
import { Material } from "../ui/material";
import type { KtAdjustedSystem } from "#/types/system";
import { AnimatePresence } from "motion/react";
import { Button } from "../ui/button";
import { motion } from "motion/react";
import { Astroid, ChevronDown } from "lucide-react";
import { cn } from "cn";
import { getColor, getColorSync, getPaletteSync, getSwatches, type Color } from "colorthief";
import { convertImageData } from "#/logic/canvas-image-rendering";
import { useQuery } from "@tanstack/react-query";
import { Separator } from "../ui/separator";
import { SystemSkeleton } from "./system-skeleton";
import { useTheme } from "next-themes";
import { Markdown } from "../mana-ui/markdown";
import { ImageZoom } from "./image-zoom-in";
import { Link } from "@tanstack/react-router";
import { TextArea } from "../ui/text-area";
import { useSystem } from "#/hooks/use-system";

export const fetchDominantColor = async (url: string) => {
  const image = await fetch(url)
    .then((v) => v.blob())
    .catch((_) => null);
  if (!image) return null;

  const imageData = await convertImageData(image);
  if (!imageData) return null;

  return (await getColor(imageData))?.hex();
};

export function SystemComponent({
  system,
  descService: { toggleExpandedDesc, expandedDescription },
}: {
  system: z.infer<typeof KtAdjustedSystem>;
  descService: { toggleExpandedDesc: (id: string) => void; expandedDescription: string | null };
}) {
  const { data: color, isLoading } = useQuery({
    queryFn: async () =>
      typeof (system.systemBanner ?? system.systemAvatar) === "string"
        ? await fetchDominantColor((system.systemBanner ?? system.systemAvatar) as string)
        : null,
    queryKey: [],
  });

  return (
    <Material
      rounding="none"
      className="relative flex flex-col gap-2 border-x-0"
      padding="none"
      style={{
        "--system-color": color,
      }}
    >
      <AnimatePresence>
        {system && (
          <Button
            rounding="pill"
            size="square-md"
            className="absolute bottom-0 left-[50%] z-30 flex translate-x-[-50%] translate-y-4 items-center gap-2 rounded-full text-xs"
            onClick={() => toggleExpandedDesc(system?.associatedUserId)}
          >
            {/* Rotate the entire cog upside down when toggled */}
            <motion.span
              animate={{ rotate: expandedDescription === system?.associatedUserId ? 180 : 0 }}
              transition={{
                duration: 0.8,
                delay: 0.05,
                ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
              }}
            >
              <ChevronDown size={16} />
            </motion.span>
          </Button>
        )}

        {system && (
          <motion.div
            className={cn(
              "system-banner-background w-full overflow-hidden rounded-b-lg p-2",
              typeof system.systemBanner !== "string" && "rounded-b-lg",
              !system.systemBanner && "min-h-[100px]",
            )}

            initial={{ opacity: 0 }}
            animate={{ opacity: 100 }}
            transition={{
              duration: 0.8,
              delay: 0.05,
              ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
            }}
          >
            {system.systemBanner && (
              <ImageZoom>
                <motion.img
                  src={system.systemBanner ?? "about:blank"}
                  style={{
                    maskImage: "linear-gradient(white, rgba(0,0,0,0.4))",
                  }}
                  className="mx-auto max-h-[250px] rounded-xl"

                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 100 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.05,
                    ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
                  }}
                />
              </ImageZoom>
            )}
          </motion.div>
        )}
        {system ? (
          <motion.div
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 100 }}
            transition={{
              duration: 0.8,
              delay: 0.05,
              ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
            }}
          >
            <SystemContents system={system} expandedDescription={expandedDescription} />
          </motion.div>
        ) : (
          <SystemSkeleton />
        )}
      </AnimatePresence>
    </Material>
  );
}

export function SystemContents({
  system,
  expandedDescription = system.associatedUserId,
  editMode = false,
}: {
  system: z.infer<typeof KtAdjustedSystem>;
  expandedDescription: string | null;
  editMode?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const { modify } = useSystem();

  return (
    <div
      className={cn(
        "flex gap-6 p-6 max-lg:flex-col lg:justify-between",
        expandedDescription !== system.associatedUserId ? "pb-0" : "pb-6",
      )}
    >
      <div className="flex w-full items-start gap-4">
        {system.systemAvatar ? (
          <ImageZoom>
            <img src={system.systemAvatar} className="w-20 rounded-full max-lg:hidden" />
          </ImageZoom>
        ) : (
          <div className="size-20 max-w-full rounded-full border bg-primary/30 max-lg:hidden"></div>
        )}
        <div className="w-full gap-2">
          <div className="flex flex-col gap-0.5">
            <div className="text-xs text-muted-foreground uppercase">System</div>
            <Link to="/profile/s/$systemId" params={{ systemId: system.associatedUserId }}>
              <h1 className="flex items-center gap-2 text-2xl transition-colors hover:text-(--system-color,var(--color-blue-500)) hover:underline dark:hover:text-(--system-color,var(--color-blue-400))">
                {system.systemAvatar && (
                  <ImageZoom className="lg:hidden">
                    <img src={system.systemAvatar} className="size-5 rounded-full" />
                  </ImageZoom>
                )}
                {system?.systemName}
              </h1>
            </Link>
            {system.systemPronouns && (
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Astroid className="size-4" />
                {system.systemPronouns}
              </span>
            )}
          </div>
          <Separator className="my-2" />
          <motion.p
            className="relative w-[500px] overflow-hidden"
            initial={{ height: "200px" }}
            animate={{
              height: expandedDescription !== system.associatedUserId ? 200 : "100%",
            }}
            data-theme={resolvedTheme}
          >
            <AnimatePresence>
              {editMode ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 100 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.05,
                    ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
                  }}
                  key="edit"
                >
                  <TextArea
                    value={system?.systemDescription ?? ""}
                    maxLength={4000}
                    onChange={(evt) => modify({ systemDescription: evt.target.value })}
                  />
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 100 }}
                  transition={{
                    duration: 0.8,
                    delay: 0.05,
                    ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
                  }}
                  key="unedit"
                >
                  <Markdown
                    content={system?.systemDescription ?? ""}
                    allowJumboEmoji={false}
                    className={cn(
                      "w-full",
                      expandedDescription !== system.associatedUserId && "relative",
                    )}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            {expandedDescription !== system.associatedUserId && (
              <div className="absolute bottom-0 z-5 h-[100px] w-full bg-[linear-gradient(transparent,white)] dark:bg-[linear-gradient(transparent,var(--color-zinc-900))]"></div>
            )}
          </motion.p>
        </div>
      </div>
      <Material elevation="high" className="mb-6 flex h-min flex-col gap-2">
        <span className="text-sm font-bold">System details</span>
        <div className="flex flex-col gap-1">
          <div className="flex min-w-65 justify-between">
            <span className="text-muted-foreground">Created at</span>
            <span>{new Date(system?.createdAt).toDateString()}</span>
          </div>
          <Separator />
          <div className="flex min-w-65 justify-between">
            <span className="text-muted-foreground">Alter count</span>
            <span>{system?.alterIds.length}</span>
          </div>
          <Separator />
          <div className="flex min-w-65 justify-between">
            <span className="text-muted-foreground">Tag count</span>
            <span>{system?.tagIds.length}</span>
          </div>
          <Separator />
          <div className="flex min-w-65 items-center justify-between">
            <span className="text-muted-foreground">Associated to</span>
            <span className="font-mono text-xs">{system.associatedUserId}</span>
          </div>
        </div>
      </Material>
    </div>
  );
}
