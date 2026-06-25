"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body style={{ background: "#070b14", color: "#e7ecf3", fontFamily: "system-ui" }}>
        <div style={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Something went wrong</h2>
          <p style={{ opacity: 0.6, fontSize: 14 }}>{error.message}</p>
          <button
            onClick={() => reset()}
            style={{ border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, padding: "6px 14px", fontSize: 14 }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
