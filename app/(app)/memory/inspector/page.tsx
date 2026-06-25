"use client";

import { MemoryInspector } from "../../../components/MemoryInspector";
import { AccuracyGraph } from "../../../components/AccuracyGraph";
import { ForgettingPreview } from "../../../components/ForgettingPreview";
import { useVerticals } from "../../../components/VerticalProvider";

export default function InspectorPage() {
  const { active } = useVerticals();
  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Memory Inspector</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Every memory by layer, with live (decayed) confidence. Pin to protect, delete to remove,
          export to JSON.
        </p>
      </div>
      <div className="mb-6">
        <ForgettingPreview vertical={active} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="panel h-[70vh] overflow-hidden">
          <MemoryInspector />
        </div>
        <AccuracyGraph vertical={active} />
      </div>
    </div>
  );
}
