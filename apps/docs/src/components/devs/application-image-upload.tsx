"use client";

import { OAuthClient } from "@better-auth/oauth-provider";
import { AvatarUpload } from "../avatar-upload";
import { createAdapter, r2Adapter } from "@uploadcn/core";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const adapter = r2Adapter({ endpoint: "/api/v1/applications/upload" });

export function ApplicationImageUpload({ application }: { application: OAuthClient }) {
  const [logoUrl, setLogoUrl] = useState<string | null>(application.logo_uri ?? null);

  return (
    <AvatarUpload
      showRemoval={logoUrl !== null}
      className="flex-col items-start"
      src={logoUrl}
      onChange={async (i) => {
        if (!i) {
          setLogoUrl(null);
          await authClient.oauth2.updateClient({
            client_id: application.client_id,
            update: { logo_uri: "" },
          });
        } else {
          setLogoUrl(i.id);
        }
      }}
      adapter={{
        ...adapter,
        upload: (context) =>
          adapter.upload({
            ...context,
            item: { ...context.item, meta: { applicationId: application.client_id } },
          }),
      }}
      name={application.client_id}
    />
  );
}
