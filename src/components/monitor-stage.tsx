import { Children, Fragment, type ReactNode } from "react";
import type { MonitorLayout } from "@/lib/board-types";

export function MonitorStage({
  layout,
  pieces,
  order,
}: {
  layout: MonitorLayout;
  pieces: Record<string, ReactNode>;
  order?: string[];
}) {
  const p = pieces;
  if (layout === "frei" && order) {
    return (
      <div className="board-frei" data-layout="frei">
        {order.map((id) => (pieces[id] ? <Fragment key={id}>{pieces[id]}</Fragment> : null))}
      </div>
    );
  }
  if (layout === "buehne") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-layout={layout}>
        <Band className="flex min-h-0 flex-[1.3] items-center justify-center">{p.clock}</Band>
        <Band className="grid grid-cols-2 gap-3 md:grid-cols-4">{p.date}{p.weather}{p.solix}{p.countdown}{p.week}</Band>
        <Band className="flex flex-wrap gap-2">{p.allday}{p.rain}{p.note}{p.photos}</Band>
        <Band className="min-h-0 flex-1">{p.calendar}{p.next}</Band>
      </div>
    );
  }
  if (layout === "leiste") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-layout={layout}>
        <Band className="grid grid-cols-2 gap-3 md:grid-cols-4">{p.clock}{p.date}{p.weather}{p.solix}{p.rain}{p.week}{p.countdown}</Band>
        <Band className="min-h-0 flex-[1.4]">{p.calendar}</Band>
        <Band className="grid grid-cols-2 gap-3">{p.next}{p.note}{p.photos}{p.allday}</Band>
      </div>
    );
  }
  if (layout === "kacheln") {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3" data-layout={layout}>
        {p.clock}
        {p.weather}{p.solix}
        {p.next}
        {p.countdown}
        {p.date}
        {p.week}
        <div className="col-span-2 min-h-0">{p.calendar}</div>
        {p.allday}
        {p.rain}
        <div className="col-span-2 min-h-52">{p.photos}</div>
        <div className="col-span-2">{p.note}</div>
      </div>
    );
  }
  if (layout === "poster") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-layout={layout}>
        <Band className="flex min-h-0 flex-[1.6] items-end justify-between gap-4">{p.clock}{p.weather}{p.solix}</Band>
        <Band className="grid grid-cols-3 gap-3">{p.date}{p.countdown}{p.rain}</Band>
        <Band className="min-h-0 max-h-[38%] flex-1">{p.calendar}</Band>
        <Band className="grid grid-cols-2 gap-3">{p.next}{p.note}{p.photos}{p.allday}{p.week}</Band>
      </div>
    );
  }
  if (layout === "fokus") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-layout={layout}>
        <Band className="grid grid-cols-3 gap-3">{p.clock}{p.date}{p.weather}{p.solix}</Band>
        <Band className="grid min-h-0 flex-[1.2] gap-3 md:grid-cols-2">{p.countdown}{p.next}</Band>
        <Band className="grid grid-cols-2 gap-3">{p.note}{p.photos}{p.rain}{p.allday}{p.week}</Band>
        <Band className="min-h-0 max-h-[34%]">{p.calendar}</Band>
      </div>
    );
  }
  if (layout === "streifen") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto" data-layout={layout}>
        <Band className="grid grid-cols-2 gap-3 md:grid-cols-4">{p.date}{p.week}{p.clock}{p.countdown}</Band>
        <Band className="grid grid-cols-2 gap-3">{p.weather}{p.solix}{p.rain}</Band>
        <Band className="min-h-52">{p.photos}</Band>
        <Band>{p.note}</Band>
        <Band>{p.allday}</Band>
        <Band>{p.next}</Band>
        <Band className="min-h-48 flex-1">{p.calendar}</Band>
      </div>
    );
  }
  if (layout === "rahmen") {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-4 gap-3" data-layout={layout}>
        <div className="col-span-4 grid grid-cols-4 gap-3">
          {p.clock}
          {p.date}
          {p.weather}{p.solix}
          {p.countdown}
        </div>
        <div className="col-span-3 min-h-0">{p.calendar}</div>
        <div className="flex flex-col gap-3">
          {p.next}
          {p.rain}
          {p.week}
        </div>
        <div className="col-span-4 min-h-40">{p.photos}</div>
        <div className="col-span-2">{p.note}</div>
        <div className="col-span-2">{p.allday}</div>
      </div>
    );
  }
  if (layout === "stapel") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto" data-layout={layout}>
        {p.date}
        {p.clock}
        {p.photos}
        {p.note}
        <Band className="grid grid-cols-2 gap-3">{p.weather}{p.solix}{p.rain}{p.countdown}{p.week}</Band>
        {p.next}
        {p.allday}
        <div className="min-h-48">{p.calendar}</div>
      </div>
    );
  }
  if (layout === "wetter") {
    return (
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2" data-layout={layout}>
        <div className="flex min-h-0 flex-col gap-3">
          {p.weather}{p.solix}
          <Band className="grid grid-cols-2 gap-3">{p.rain}{p.date}{p.clock}{p.countdown}</Band>
          {p.photos}
          {p.note}
        </div>
        <div className="flex min-h-0 flex-col gap-3">
          {p.next}
          {p.allday}
          <div className="min-h-0 flex-1">{p.calendar}</div>
          {p.week}
        </div>
      </div>
    );
  }
  if (layout === "woche") {
    return (
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[0.8fr_1.2fr]" data-layout={layout}>
        <div className="flex min-h-0 flex-col gap-3">
          {p.week}
          {p.date}
          {p.clock}
          {p.weather}{p.solix}
          {p.photos}
          {p.note}
        </div>
        <div className="flex min-h-0 flex-col gap-3">
          <Band className="grid grid-cols-2 gap-3">{p.countdown}{p.rain}{p.next}</Band>
          {p.allday}
          <div className="min-h-0 flex-1">{p.calendar}</div>
        </div>
      </div>
    );
  }
  if (layout === "notiz") {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3" data-layout={layout}>
        <Band className="min-h-0 flex-[1.1]">{p.photos}{p.note}{p.next}</Band>
        <Band className="grid grid-cols-2 gap-3 md:grid-cols-4">{p.clock}{p.date}{p.weather}{p.solix}{p.countdown}</Band>
        <Band className="flex flex-wrap gap-2">{p.allday}{p.rain}{p.week}</Band>
        <Band className="min-h-0 flex-1">{p.calendar}</Band>
      </div>
    );
  }
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-3" data-layout="spalte">
      <div className="grid min-h-0 gap-3 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex min-h-0 flex-col gap-3">
          {p.clock}
          <Band className="grid grid-cols-2 gap-3">{p.date}{p.weather}{p.week}</Band>
          <div className="min-h-0">{p.solix}</div>
        </div>
        <div className="min-h-0">{p.calendar}</div>
      </div>
      <Band className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(14rem,1fr))]">{p.countdown}{p.rain}{p.next}{p.note}{p.photos}{p.allday}</Band>
    </div>
  );
}

function Band({ className, children }: { className?: string; children: ReactNode }) {
  const items = Children.toArray(children).filter((child) => child != null);
  if (items.length === 0) return null;
  return <div className={className}>{items}</div>;
}
