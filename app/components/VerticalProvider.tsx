"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface VerticalInfo {
  id: string;
  displayName: string;
  icon: string;
  description: string;
  enabled: boolean;
  categories: string[];
  score: number;
  activeMemories: number;
  avgConfidence: number;
  patterns: number;
}

interface Ctx {
  verticals: VerticalInfo[];
  active: string;
  setActive: (id: string) => void;
  loading: boolean;
  refresh: () => void;
}

const VerticalCtx = createContext<Ctx | null>(null);

export function VerticalProvider({ children }: { children: ReactNode }) {
  const [verticals, setVerticals] = useState<VerticalInfo[]>([]);
  const [active, setActiveState] = useState<string>("career");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const res = await fetch("/api/verticals", { cache: "no-store" });
      const data = await res.json();
      setVerticals(data.verticals ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("praxis.vertical") : null;
    if (saved) setActiveState(saved);
    refresh();
  }, []);

  function setActive(id: string) {
    setActiveState(id);
    if (typeof window !== "undefined") localStorage.setItem("praxis.vertical", id);
  }

  return (
    <VerticalCtx.Provider value={{ verticals, active, setActive, loading, refresh }}>
      {children}
    </VerticalCtx.Provider>
  );
}

export function useVerticals(): Ctx {
  const ctx = useContext(VerticalCtx);
  if (!ctx) throw new Error("useVerticals must be used within VerticalProvider");
  return ctx;
}
