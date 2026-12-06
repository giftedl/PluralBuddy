import { Markdown } from "#/components/mana-ui/markdown";
import { ImageZoom } from "#/components/systems/image-zoom-in";
import { fetchDominantColor } from "#/components/systems/system-component";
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
import { Astroid } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect } from "react";

export const Route = createFileRoute("/profile/s/$systemId")({
  component: RouteComponent,
});

function RouteComponent() {
  let { systemId } = Route.useParams();
  if (systemId === "me") systemId = "@me";

  const system = useSystem({ systemId });
  const { data: color, refetch } = useQuery({
    queryFn: async () =>
      typeof (system?.systemBanner ?? system?.systemAvatar) === "string"
        ? await fetchDominantColor((system?.systemBanner ?? system?.systemAvatar) as string)
        : null,
    queryKey: [],
  });
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    refetch();
  }, [system]);

  return (
    <main className="w-full overflow-auto pb-6">
      <Material rounding="none" className="relative flex flex-col gap-2 border-x-0" padding="none">
        <AnimatePresence>
          {system && (
            <motion.div
              className={cn(
                "system-banner-background w-full overflow-hidden rounded-b-lg p-2",
                typeof system.systemBanner !== "string" && "rounded-b-lg",
                !system.systemBanner && "min-h-[100px]",
              )}
              style={{
                "--system-color": color,
              }}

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
              <div className={cn("flex gap-6 p-6 pb-6 max-lg:flex-col lg:justify-between")}>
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
                      <Link
                        to="/profile/s/$systemId"
                        params={{ systemId: system.associatedUserId }}
                      >
                        <h1 className="flex items-center gap-2 text-2xl transition-colors hover:text-blue-100 hover:underline dark:hover:text-blue-400">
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
                    <p
                      className="relative h-full w-[500px] overflow-hidden"
                      data-theme={resolvedTheme}
                    >
                      <Markdown
                        content={system?.systemDescription ?? ""}
                        allowJumboEmoji={false}
                        className={cn("w-full")}
                      />
                    </p>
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
            </motion.div>
          ) : (
            <SystemSkeleton />
          )}
        </AnimatePresence>
      </Material>
    </main>
  );
}
