import { PSystemObject, type PSystem } from "plurography";
import { useEffect, useState } from "react";
import { useDexie } from "./use-dexie";
import { useQuery } from "@tanstack/react-query";
import { getSystemData, UnauthenticatedError } from "#/logic/api";
import { useLiveQuery } from "dexie-react-hooks";
import { KtAdjustedSystem } from "#/types/system";
import { useUnauthenticatedDialogCtx } from "#/components/auth/client-sided-auth-dialog";

export function useSystem(
  {
    systemId,
    cacheOk = false,
  }: {
    systemId: "@me" | string;
    /* Don't try to go to system data if cache is okay to use */
    cacheOk?: boolean;
  } = {
    systemId: "@me",
  },
) {
  const { systems } = useDexie();
  const systemStored = useLiveQuery(() => systems.get(systemId));
  const { setUnauthenticatedDialogState } = useUnauthenticatedDialogCtx();

  if (!cacheOk) {
    const { data: system, failureReason } = useQuery({
      queryFn: async () => getSystemData({ systemId }),
      queryKey: [`system/${systemId}`],
    });

    useEffect(() => {
      if (failureReason instanceof UnauthenticatedError)
        setUnauthenticatedDialogState(true)
    }, [failureReason])

    useEffect(() => {
      if (system !== undefined)
        systems.upsert(systemId, {
          systemBanner: null,
          systemAvatar: null,
          ...system,
          associatedUserId: systemId,
        });
    }, [system]);

    return (system ?? systemStored) ? KtAdjustedSystem.parse(system ?? systemStored) : undefined;
  }

  return systemStored ? KtAdjustedSystem.parse(systemStored) : undefined
}
