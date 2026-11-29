export function collectRoutePathsFromTree(routeTree: unknown): string[] {
  const paths = new Set<string>();
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const record = node as { fullPath?: unknown; children?: unknown };
    if (typeof record.fullPath === "string" && record.fullPath.startsWith("/")) {
      paths.add(record.fullPath);
    }
    if (Array.isArray(record.children)) {
      for (const child of record.children) walk(child);
    } else if (record.children && typeof record.children === "object") {
      for (const child of Object.values(record.children)) walk(child);
    }
  };
  walk(routeTree);
  return [...paths];
}

export function installPreviewHostBridge({
  navigate,
  getRoutePaths,
}: {
  navigate: (path: string) => void;
  getRoutePaths: () => string[];
}): () => void {
  if (typeof window === "undefined") return () => {};
  const onMessage = (event: MessageEvent) => {
    if (window.parent !== window && event.source !== window.parent) return;
    const data = event.data as { type?: string; path?: string } | null;
    if (!data || typeof data !== "object") return;
    if (
      data.type === "grok:navigate" &&
      typeof data.path === "string" &&
      /^\/(?!\/)[^\r\n]*$/.test(data.path)
    ) {
      navigate(data.path);
    } else if (data.type === "grok:get-routes" && window.parent !== window) {
      window.parent.postMessage(
        { type: "grok:routes", paths: getRoutePaths() },
        "*",
      );
    }
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}
