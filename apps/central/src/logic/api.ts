import type { PSystem, PSystemObject } from "plurography";
import type z from "zod";

export class UnauthenticatedError extends Error {
  constructor() {
    super("You are not authenticated.");
  }
}

export const serverUrl = import.meta.env.VITE_SERVER_URL;

export async function getProfileData(): Promise<CentralProfile> {
  return await fetch(`${serverUrl}/api/v1/authentication/profile`).then((v) => {
    if (v.status === 401) throw new UnauthenticatedError();
    if (v.status !== 200) throw new Error("Cannot succeed.");
    return v.json();
  });
}

export type CentralProfile = {
  sub: string;
  name: string;
  picture?: string;
};

export async function getSystemData({ systemId }: { systemId: string }): Promise<PSystem> {
  return await fetch(`${serverUrl}/api/v1/system/${systemId}`).then((v) => {
    if (v.status === 401) throw new UnauthenticatedError();
    if (v.status !== 200 && v.status !== 204) throw new Error("Cannot succeed.");
    return v.json();
  });
}

export async function editSystemData({
  systemId,
  data,
}: {
  systemId: string;
  data: Partial<z.infer<typeof PSystemObject>>;
}) {
  return await fetch(`${serverUrl}/api/v1/system`, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    method: "POST"
  }).then((v) => {
    if (v.status === 401) throw new UnauthenticatedError();
    if (v.status !== 200 && v.status !== 204) throw new Error("Cannot succeed.");
    return v.json();
  });
}
