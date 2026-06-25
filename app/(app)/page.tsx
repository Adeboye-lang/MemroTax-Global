"use client";

import { Chat } from "../components/Chat";
import { MemoryInspector } from "../components/MemoryInspector";

export default function Home() {
  return (
    <div className="flex h-screen">
      <div className="flex-1 min-w-0 border-r border-white/8">
        <Chat />
      </div>
      <div className="w-[360px] shrink-0 hidden lg:block">
        <MemoryInspector />
      </div>
    </div>
  );
}
