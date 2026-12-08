import { createFileRoute } from "@tanstack/react-router";
import { Astroid, ChevronDown, ChevronUp } from "lucide-react";
import { Material } from "#/components/ui/material";
import { useAuth } from "#/hooks/use-auth";
import { useSystem } from "#/hooks/use-system";
import { Separator } from "#/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { AnimatePresence, motion } from "motion/react";
import { Skeleton } from "#/components/ui/skeleton";
import { SystemSkeleton } from "#/components/systems/system-skeleton";
import { cn } from "cn";
import { Spinner } from "#/components/ui/spinner";
import { Markdown } from "#/components/mana-ui/markdown";
import { useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "#/components/ui/button";
import { SystemComponent } from "#/components/systems/system-component";

export const Route = createFileRoute("/_requiresAuth/")({ component: App });

function App() {
  const { profile } = useAuth();
  const {system} = useSystem();
  const [expandedDescription, setExpandedDescription] = useState<string | null>(null);

  const toggleExpandedDesc = (id: string) => {
    if (expandedDescription === id) {
      setExpandedDescription(null);
    } else {
      setExpandedDescription(id);
    }
  };

  return (
    <main className="relative h-screen w-full overflow-auto pb-[300px]">
      <motion.div
        className="mb-6 pt-6 sm:px-4"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 100, y: 0 }}
        transition={{
          duration: 0.8,
          delay: 0,
          ease: (t) => (t === 1.0 ? t : 1.0 - Math.pow(2.0, -10.0 * t)),
        }}
      >
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back, {profile?.name}!</h1>
      </motion.div>

      {system && (
        <SystemComponent
          system={system}
          descService={{ expandedDescription, toggleExpandedDesc }}
        />
      )}
    </main>
  );
}
