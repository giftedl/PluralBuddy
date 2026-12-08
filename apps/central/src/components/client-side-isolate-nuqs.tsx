import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import { useEffect, useState, type ReactNode } from "react";

export function IsolateNuqsProvider({ children }: { children: ReactNode }) {
    const [ready, setReady] = useState(false);

    useEffect(() => setReady(true))

    if (!ready) return children;

    return <NuqsAdapter>{children}</NuqsAdapter>
}