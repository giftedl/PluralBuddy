import { TanStackDevtools } from "@tanstack/react-devtools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { ThemeProvider } from "next-themes";
import { AppTopbar } from "#/components/top-bar.tsx";
import appCss from "../styles.css?url";
import { AuthenticationProvider } from "#/logic/auth-ctx";
import { SidebarProvider } from "#/components/sidebar";
import "discord-mana-ui/blocks.css";
import "discord-mana-ui/tokens.css";
import "discord-mana-ui/styles.css";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import { ErrorComponent } from "#/components/error";
import { ShowUnauthenticatedDialogProvider } from "#/components/auth/client-sided-auth-dialog";
import { IsolateNuqsProvider } from "#/components/client-side-isolate-nuqs";
import { SystemContextProvider } from "#/hooks/use-system";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "PluralBuddy Central",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  errorComponent: ErrorComponent,
});

export const queryClient = new QueryClient();

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <ThemeProvider defaultTheme="dark" attribute="class" enableSystem disableTransitionOnChange>
        <head>
          <HeadContent />
          <Scripts />
        </head>
        <body className="font-sans antialiased ">
          <QueryClientProvider client={queryClient}>
            <AuthenticationProvider>
              <AppTopbar />

              <IsolateNuqsProvider>
                <SidebarProvider>
                  <SystemContextProvider>
                    <ShowUnauthenticatedDialogProvider>
                      {children}
                    </ShowUnauthenticatedDialogProvider>
                  </SystemContextProvider>
                </SidebarProvider>
              </IsolateNuqsProvider>
            </AuthenticationProvider>
          </QueryClientProvider>
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        </body>
      </ThemeProvider>
    </html>
  );
}
