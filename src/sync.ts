import { readFile } from "node:fs/promises";
import type { Config } from "./config.ts";
import { validateCalendar } from "./validate.ts";
import { writeAtomic } from "./writeAtomic.ts";

/** Written next to the calendar file so other apps can see how fresh it is. */
export interface SyncStatus {
  lastAttemptAt: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  consecutiveFailures: number;
  eventCount: number | null;
  bytes: number | null;
}

export type SyncResult =
  { ok: true; eventCount: number; bytes: number } | { ok: false; error: string };

export const statusPath = (output: string) => `${output}.status.json`;

export async function syncOnce(
  config: Pick<Config, "icsUrl" | "output" | "timeoutSeconds">,
  now: () => Date = () => new Date(),
): Promise<SyncResult> {
  const previous = await readStatus(config.output);
  const attemptAt = now().toISOString();
  try {
    const body = await download(config.icsUrl, config.timeoutSeconds);
    const { eventCount } = validateCalendar(body);
    await writeAtomic(config.output, body);
    const bytes = Buffer.byteLength(body);
    await writeStatus(config.output, {
      lastAttemptAt: attemptAt,
      lastSuccessAt: attemptAt,
      lastError: null,
      consecutiveFailures: 0,
      eventCount,
      bytes,
    });
    return { ok: true, eventCount, bytes };
  } catch (err) {
    const error = describe(err, config.icsUrl);
    await writeStatus(config.output, {
      lastAttemptAt: attemptAt,
      lastSuccessAt: previous?.lastSuccessAt ?? null,
      lastError: error,
      consecutiveFailures: (previous?.consecutiveFailures ?? 0) + 1,
      eventCount: previous?.eventCount ?? null,
      bytes: previous?.bytes ?? null,
    }).catch(() => {});
    return { ok: false, error };
  }
}

async function download(url: string, timeoutSeconds: number): Promise<string> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutSeconds * 1000),
    headers: { accept: "text/calendar" },
  });
  if (!res.ok) throw new Error(`calendar server replied ${res.status} ${res.statusText}`);
  return res.text();
}

/** Error text without the secret calendar address. */
function describe(err: unknown, secretUrl: string): string {
  const message =
    err instanceof Error
      ? err.name === "TimeoutError"
        ? "download timed out"
        : err.cause instanceof Error
          ? `${err.message}: ${err.cause.message}`
          : err.message
      : String(err);
  return message.split(secretUrl).join("<calendar url>");
}

async function readStatus(output: string): Promise<SyncStatus | null> {
  try {
    return JSON.parse(await readFile(statusPath(output), "utf8")) as SyncStatus;
  } catch {
    return null;
  }
}

async function writeStatus(output: string, status: SyncStatus): Promise<void> {
  await writeAtomic(statusPath(output), JSON.stringify(status, null, 2) + "\n");
}
