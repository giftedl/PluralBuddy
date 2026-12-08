import { PSystemObject, type PSystem } from "plurography";
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useDexie } from "./use-dexie";
import { useQuery } from "@tanstack/react-query";
import { editSystemData, getSystemData, UnauthenticatedError } from "#/logic/api";
import { useLiveQuery } from "dexie-react-hooks";
import { KtAdjustedSystem } from "#/types/system";
import { useUnauthenticatedDialogCtx } from "#/components/auth/client-sided-auth-dialog";
import pkg from "lodash";
const { throttle } = pkg;

/**
 * For an explanation, staleness only matters where the system _is_ itself, because you cannot update any other
 * system besides the one logged in.
 */

export const StaleSystemContext = createContext<{
  stale: boolean;
  setStale: (newStale: boolean) => void;
}>({ stale: false, setStale: () => {} });

export function SystemContextProvider({ children }: { children: ReactNode }) {
  const [stale, setStale] = useState(false);

  return createElement(StaleSystemContext.Provider, { children, value: { stale, setStale } });
}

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
  // Wait atleast 5 seconds before mutating a system upstream to avoid request spam.
  const mutateSystem = throttle(
    (systemData: Partial<PSystem>) => editSystemData({ systemId, data: systemData }),
    5000, { 'leading': true }
  );
  const systemStalenessCtx = useContext(StaleSystemContext);

  const { systems } = useDexie();
  const systemStored = useLiveQuery(() => systems.get(systemId));
  const { setUnauthenticatedDialogState } = useUnauthenticatedDialogCtx();

  if (!cacheOk) {
    const { data: system, failureReason } = useQuery({
      queryFn: async () => getSystemData({ systemId }),
      queryKey: [`system/${systemId}`],
    });

    useEffect(() => {
      if (failureReason instanceof UnauthenticatedError) setUnauthenticatedDialogState(true);
    }, [failureReason]);

    useEffect(() => {
      if (system !== undefined)
        systems.upsert(systemId, {
          systemBanner: null,
          systemAvatar: null,
          ...system,
          associatedUserId: systemId,
        });
    }, [system]);

    return {
      system:
        ((systemStalenessCtx.stale ? undefined : system) ?? systemStored)
          ? KtAdjustedSystem.parse((systemStalenessCtx.stale ? undefined : system) ?? systemStored)
          : undefined,
      modify: (newSystemData: Partial<PSystem>) => {
        if (systemId !== "@me") throw new Error("You cannot modify a system that isn't your own.");

        systemStalenessCtx.setStale(true);
        systems.update(systemId, newSystemData);

        mutateSystem(newSystemData)?.then(() => systemStalenessCtx.setStale(false));
      },
    };
  }

  return { system: systemStored ? KtAdjustedSystem.parse(systemStored) : undefined, modify: () => {} };
}
