"use client";

import { OAuthClient } from "@better-auth/oauth-provider";
import { useState } from "react";
import { Field, FieldContent, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";

export function ApplicationNameChanger({ application }: { application: OAuthClient }) {
  const [appName, setAppName] = useState<string>(application.client_name ?? "");

  return (
    <Field orientation="vertical">
      <FieldContent>
        <FieldLabel htmlFor="client-name">Name</FieldLabel>
      </FieldContent>
      <Input id="client-name" value={appName} onChange={(evt) => setAppName(evt.target.value)} />
    </Field>
  );
}
