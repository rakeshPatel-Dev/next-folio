import { SeverityNumber, type Logger } from "@opentelemetry/api-logs"
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http"
import { resourceFromAttributes } from "@opentelemetry/resources"
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs"

const SERVICE_NAME = "next-folio"

let provider: LoggerProvider | null | undefined
let warned = false

// Built lazily so a missing PostHog config never breaks boot or build.
function getProvider(): LoggerProvider | null {
  if (provider !== undefined) return provider

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST

  if (!token || !host) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST"
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      )
    }
    provider = null
    return provider
  }

  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": SERVICE_NAME }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  })
  return provider
}

// Dedicated logger: only lines emitted through posthogLog reach PostHog.
// Existing console/app logs are NOT exported.
export function posthogLog(
  severity: "info" | "warn" | "error",
  body: string,
  attributes: Record<string, string | number | boolean> = {},
) {
  try {
    const logger: Logger | undefined = getProvider()?.getLogger(SERVICE_NAME)
    logger?.emit({
      body,
      severityNumber:
        severity === "error"
          ? SeverityNumber.ERROR
          : severity === "warn"
            ? SeverityNumber.WARN
            : SeverityNumber.INFO,
      severityText: severity.toUpperCase(),
      attributes,
    })
  } catch {
    // Logging must never affect the app's own work.
  }
}

// Bounded, error-safe flush for short-lived handlers; call inside after().
export async function flushPostHogLogs() {
  try {
    await Promise.race([
      getProvider()?.forceFlush(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
  } catch {
    // ignore delivery errors
  }
}
