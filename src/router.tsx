import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

function AppErrorComponent({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="shell flex min-h-dvh items-center justify-center p-6">
      <div className="card max-w-md p-6">
        <p className="kicker">Fehler</p>
        <h1 className="mt-2 font-display text-2xl italic">
          Etwas ist schiefgelaufen
        </h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
      </div>
    </div>
  );
}

export function getRouter() {
  return createRouter({
    routeTree,
    defaultPreload: "intent",
    defaultErrorComponent: AppErrorComponent,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
