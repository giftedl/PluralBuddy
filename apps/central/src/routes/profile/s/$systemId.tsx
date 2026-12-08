import { Markdown } from "#/components/mana-ui/markdown";
import { ImageZoom } from "#/components/systems/image-zoom-in";
import { fetchDominantColor, SystemContents } from "#/components/systems/system-component";
import { SystemSkeleton } from "#/components/systems/system-skeleton";
import { Button } from "#/components/ui/button";
import { Material } from "#/components/ui/material";
import { Separator } from "#/components/ui/separator";
import { useSystem } from "#/hooks/use-system";
import { UnauthenticatedError } from "#/logic/api";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createFileRoute } from "@tanstack/react-router";
import { cn } from "cn";
import { Astroid, Pencil } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { parseAsBoolean, useQueryState } from "nuqs";

export const Route = createFileRoute("/profile/s/$systemId")({
  component: RouteComponent,
});

function RouteComponent() {
  let { systemId } = Route.useParams();
  if (systemId === "me") systemId = "@me";

  const {system} = useSystem({ systemId });
  const { data: color, refetch } = useQuery({
    queryFn: async () =>
      typeof (system?.systemBanner ?? system?.systemAvatar) === "string"
        ? await fetchDominantColor((system?.systemBanner ?? system?.systemAvatar) as string)
        : null,
    queryKey: [],
  });
  const [editMode, setEditMode] = useQueryState('e', parseAsBoolean.withDefault(false));

  useEffect(() => {
    refetch();
  }, [system]);

  return (
    <main className="w-full overflow-auto pb-6">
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
            <motion.div
              className={cn(
                "system-banner-background relative w-full overflow-hidden rounded-b-lg p-2",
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
                  <img
                    src={system.systemBanner ?? "about:blank"}
                    style={{
                      maskImage: "linear-gradient(white, rgba(0,0,0,0.4))",
                    }}
                    className="mx-auto max-h-[250px] rounded-xl"
                  />
                </ImageZoom>
              )}
              <div className="absolute top-[4px] right-[4px]">
                <Button
                  className="flex items-center justify-center"
                  size="square-md"
                  onClick={() => setEditMode(!editMode)}
                >
                  <Pencil className="size-4" />
                </Button>
              </div>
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
              <SystemContents system={system} expandedDescription={system.associatedUserId} editMode={editMode} />
            </motion.div>
          ) : (
            <SystemSkeleton />
          )}
        </AnimatePresence>
      </Material>
    </main>
  );
}
