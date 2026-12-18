export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { posthogLog } = await import("./lib/posthog-logs")
    // Emit and move on: delivery is batched in the background and never blocks boot.
    posthogLog("info", "next-folio server started", {
      node_env: process.env.NODE_ENV ?? "unknown",
    })
  }
}
