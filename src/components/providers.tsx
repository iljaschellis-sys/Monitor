import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 2,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
          },
        },
      }),
  );
  useEffect(() => {
    const wake = () => {
      void client.cancelQueries();
      void client.invalidateQueries();
    };
    window.addEventListener("monitor-awake", wake);
    return () => window.removeEventListener("monitor-awake", wake);
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}