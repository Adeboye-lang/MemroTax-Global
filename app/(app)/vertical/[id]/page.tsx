"use client";

import { use, useEffect } from "react";
import { Chat } from "../../../components/Chat";
import { MemoryInspector } from "../../../components/MemoryInspector";
import { AccuracyGraph } from "../../../components/AccuracyGraph";
import { ContradictionInbox } from "../../../components/ContradictionInbox";
import { useVerticals } from "../../../components/VerticalProvider";

export default function VerticalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { setActive, verticals } = useVerticals();
  const info = verticals.find((v) => v.id === id);

  // Keep the global active vertical in sync with the deep-dive being viewed.
  useEffect(() => {
    setActive(id);
  }, [id, setActive]);

  return (
    <div className="flex h-screen">
      <div className="flex-1 min-w-0 border-r border-white/8">
        <Chat vertical={id} />
      </div>
      <div className="w-[420px] shrink-0 overflow-y-auto hidden lg:flex flex-col">
        <div className="px-4 py-3 border-b border-white/8">
          <div className="label">{info?.displayName ?? id}</div>
          <div className="text-xs text-[var(--muted)] mt-0.5">{info?.description}</div>
        </div>
        <div className="p-4 border-b border-white/8">
          <AccuracyGraph vertical={id} />
        </div>
        <div className="h-[40vh] border-b border-white/8 overflow-hidden">
          <MemoryInspector vertical={id} />
        </div>
        <div className="p-4">
          <ContradictionInbox vertical={id} />
        </div>
      </div>
    </div>
  );
}
