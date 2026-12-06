import { PSystemObject, type PSystem } from "plurography";
import { useEffect, useState } from "react";
import { useDexie } from "./use-dexie";
import { useQuery } from "@tanstack/react-query";
import { getSystemData } from "#/logic/api";
import { useLiveQuery } from "dexie-react-hooks";
import { KtAdjustedSystem } from "#/types/system";

export function useSystem({ systemId }: { systemId: "@me" | string } = { systemId: "@me" }) {
  const { systems } = useDexie();
  const systemStored = useLiveQuery(() => systems.get(systemId))
  const { data: system, } = useQuery({
    queryFn: async () => getSystemData({ systemId }),
    queryKey: [`system/${systemId}`],
  });
  

  useEffect(() => {
    if (system !== undefined)
      systems.upsert(systemId, {...system, associatedUserId: systemId});
  }, [system])

  return (system ?? systemStored) ? 
    KtAdjustedSystem.parse(system ?? systemStored) : undefined;
}
