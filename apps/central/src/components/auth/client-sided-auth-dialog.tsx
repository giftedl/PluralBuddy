import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTrigger } from "../ui/dialog";
import { Material } from "../ui/material";
import { Placeholder } from "../ui/placeholder";
import { Frown, X } from "lucide-react";
import { Button } from "../ui/button";
import { Discord } from "../ui/discord";
import { useAuth } from "#/hooks/use-auth";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { useDexie } from "#/hooks/use-dexie";

export type AuthenticationContextType = {
  showUnauthenticatedDialog: boolean;
  setUnauthenticatedDialogState: (state: boolean) => void;
};

export const AuthenticationContext = createContext<AuthenticationContextType>({
  showUnauthenticatedDialog: false,
  setUnauthenticatedDialogState: () => {},
});

export function useUnauthenticatedDialogCtx() {
  const { showUnauthenticatedDialog, setUnauthenticatedDialogState } =
    useContext(AuthenticationContext);

  return { showUnauthenticatedDialog, setUnauthenticatedDialogState };
}

export function ShowUnauthenticatedDialogProvider({ children }: { children: ReactNode }) {
  const [showUnauthenticatedDialog, setUnauthenticatedDialogState] = useState(false);
  const [fuckSSR, setFuckSSR] = useState(false);
  const { login } = useAuth();
  const dexie = useDexie();

  useEffect(() => setFuckSSR(true));
  useEffect(() => {
    if (showUnauthenticatedDialog) {
      dexie.db.delete()
    }
  }, [showUnauthenticatedDialog])

  // Sure love how hooks break if SSR is enabled! Love ya React 19.
  if (!fuckSSR) return children;


  return (
    <AuthenticationContext.Provider
      value={{ showUnauthenticatedDialog, setUnauthenticatedDialogState }}
    >
      <Dialog open={showUnauthenticatedDialog}>
        <DialogContent
          className="p-0 z-100 h-screen overflow-hidden"
          showCloseButton={false}
        >
          <Material className="border-0 z-100 flex h-screen min-h-[calc(100vh-57px)] flex-col justify-center gap-2 border-t-0 text-center">
            <Placeholder
              icon={<Frown />}
              title="Login Required"
              description="You must login to Discord to see this data."
              className=" z-200 w-full"
            >
              <Button
                className="mt-2 flex items-center gap-2 bg-[#5865F2]! text-white!"
                onClick={() => login({ redirectUri: "/" })}
              >
                <Discord className="size-4 fill-white" />
                Login with Discord
              </Button>
            </Placeholder>
          </Material>
        </DialogContent>
      </Dialog>
      {children}
    </AuthenticationContext.Provider>
  );
}
