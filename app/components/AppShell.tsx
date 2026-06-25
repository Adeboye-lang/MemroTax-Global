"use client";

import type { ReactNode } from "react";
import { VerticalProvider } from "./VerticalProvider";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <VerticalProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </VerticalProvider>
  );
}
