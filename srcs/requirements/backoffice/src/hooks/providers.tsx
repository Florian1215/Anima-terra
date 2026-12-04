"use client";

import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {ReactNode, useState} from "react";

export default function QueryProviders({children}: {children: ReactNode}) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {staleTime: 30_000, retry: false, refetchOnWindowFocus: true},
        },
    }));

    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
