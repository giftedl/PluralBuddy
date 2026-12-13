/**  * PluralBuddy Discord Bot  *  - is licensed under Apache License 2.0.  */

import { redirect } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/animate-ui/components/radix/dropdown-menu";
import { cn } from "@/lib/utils";
import { ArrowUpRight, EllipsisIcon, Pencil, Trash, X } from "lucide-react";
import Link from "next/link";
import { DeleteAppForm } from "@/components/devs/delete-app-form";
import { Separator } from "@/components/ui/separator";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ClientSecretInput } from "@/components/devs/client-secret-input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScopesForm } from "@/components/devs/scopes-form";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Button } from "@/components/ui/shadcn-button";
import { Badge } from "@/components/ui/badge";
import { RedirectURLs } from "@/components/devs/redirect-urls";
import type { Metadata, ResolvingMetadata, Viewport } from "next";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { DiscordLoginComponent } from "@/components/discord-login";
import { AIAPCard } from "@/components/devs/aiap";
import { TRPCReactProvider } from "@/server/client";
import { Switch } from "@/components/ui/switch";
import { DeviceAuthorizationSwitch } from "@/components/devs/device-authorization-switch";
import { AvatarUpload } from "@/components/avatar-upload";
import { ApplicationImageUpload } from "@/components/devs/application-image-upload";
import { ApplicationNameChanger } from "@/components/devs/application-name-change";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { OpenInOAuth } from "@/components/devs/open-in";

export const metadata: Metadata = {
  title: "Developer Application | PluralBuddy",
  description:
    "Use PluralBuddy's OAuth API to get data about system and alters dynamically without over-exposing details about your users.",
  applicationName: "PluralBuddy",
};

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ application: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session === null) {
    return <DiscordLoginComponent />;
  }

  const { application } = await params;
  const apps = await auth.api.getOAuthClients({
    // This endpoint requires session cookies.
    headers: await headers(),
  });

  const app = apps?.find((app) => app.client_id === application);

  if (app === undefined) redirect("/developers/applications");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 md:px-4 max-md:px-2 pt-24 items-center mx-auto max-w-[1000px] max-xl:pt-26 mb-3">
      <div className="flex justify-between items-center gap-6 w-full">
        <div className="flex items-center gap-3">
          <Avatar className="size-16" roundedCorners="app">
            <AvatarFallback className="rounded-lg">{(app.client_name ?? "?")[0].toLocaleUpperCase()}</AvatarFallback>
            <AvatarImage src={app.logo_uri} alt={app.client_name} className="rounded-lg" />
          </Avatar>
          <div className=" gap-3 flex-1 min-w-0">
            <strong className="text-lg whitespace-nowrap mr-3">{app.client_name}</strong>
            <br />
            <span className="min-w-0">
              <Link href="/developers/applications" className="text-primary">
                Back to applications
              </Link>
            </span>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn("inline-flex items-center gap-1")}
            >
              <EllipsisIcon size={16} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DeleteAppForm application={app}>
              <Trash className="text-red-400" /> Delete Application
            </DeleteAppForm>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Separator />

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <div className="flex gap-3">
            <div>
              <FieldLabel htmlFor="client-id" className="pl-1">
                App Icon
              </FieldLabel>
              <ApplicationImageUpload application={app} />
            </div>
            <FieldGroup>
              <ApplicationNameChanger application={app} />
            </FieldGroup>
          </div>
          <Separator />
          <FieldGroup>
            <Field orientation="responsive">
              <FieldContent>
                <FieldLabel htmlFor="client-id">Client ID</FieldLabel>
              </FieldContent>
              <Input id="client-id" readOnly value={app.client_id} className="!w-[245px]" />
            </Field>
            <Field orientation="responsive">
              <FieldContent>
                <FieldLabel htmlFor="client-secret">Client Secret</FieldLabel>
                <FieldDescription>
                  If you reset the client secret, you will not see it again.
                </FieldDescription>
              </FieldContent>
              <ClientSecretInput application={app} />
            </Field>
            <Field orientation="responsive">
              <FieldContent>
                <FieldLabel htmlFor="client-secret">Support Device Authorization</FieldLabel>
                <FieldDescription>
                  This will enable dual device authorization, allowing wider access for environments
                  without an available web browser by utilizing an authorization code. See{" "}
                  <a href="https://datatracker.ietf.org/doc/html/rfc8628" target="_blank">
                    RFC 8628
                  </a>
                  .
                </FieldDescription>
              </FieldContent>
              <DeviceAuthorizationSwitch application={app} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>Redirect URI(s)</CardTitle>
        </CardHeader>
        <CardContent>
          <RedirectURLs application={app} />
        </CardContent>
      </Card>

      <ScopesForm application={app} />

      {/** Whoops :3 Probably should have put this provider in the layout, oh well. */}
      <TRPCReactProvider>
        <AIAPCard integrationId={app.client_id} existingId={(app.aaid as string) ?? ""} />

        <OpenInOAuth integrationId={app.client_id} existing={app} />
      </TRPCReactProvider>
    </main>
  );
}
