import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MonitorView } from "@/components/monitor-view";
import { useHerd } from "@/lib/use-herd";

export const Route = createFileRoute("/tv/$code")({
  component: TvMonitor,
});

function TvMonitor() {
  const { code } = Route.useParams();
  const herd = useHerd(code, { listenFeed: true });
  const [anchor] = useState(() => new Date().toISOString());

  return <MonitorView herd={herd} anchor={anchor} locked />;
}
