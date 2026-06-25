import type { ReactNode } from "react";
import { AppShell } from "../components/AppShell";

// App routes are DB/Qwen-driven and client-stateful — render dynamically.
export const dynamic = "force-dynamic";

// The app shell (vertical provider + sidebar) is a client boundary. Keeping it
// in this route-group layout — not the root layout — means Next's internal
// /_not-found and /_global-error pages don't pull the client context graph into
// their prerender.
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
