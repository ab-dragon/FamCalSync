import { setTimeout as sleep } from "node:timers/promises";
import { loadConfig, type Config } from "./config.ts";
import { syncOnce } from "./sync.ts";

const log = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`);

async function runOnce(config: Config): Promise<boolean> {
  const result = await syncOnce(config);
  if (result.ok) {
    log(`updated ${config.output} (${result.eventCount} events, ${result.bytes} bytes)`);
  } else {
    log(`sync failed, kept previous calendar file: ${result.error}`);
  }
  return result.ok;
}

async function runForever(config: Config): Promise<void> {
  const stop = new AbortController();
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      log(`received ${signal}, stopping`);
      stop.abort();
    });
  }
  log(`syncing every ${config.intervalSeconds}s to ${config.output}`);
  while (!stop.signal.aborted) {
    await runOnce(config);
    await sleep(config.intervalSeconds * 1000, undefined, { signal: stop.signal }).catch(() => {});
  }
}

async function main(): Promise<void> {
  const command = process.argv[2] ?? "run";
  const config = loadConfig();
  if (command === "once") {
    process.exitCode = (await runOnce(config)) ? 0 : 1;
  } else if (command === "run") {
    await runForever(config);
  } else {
    console.error("usage: famcalsync [run|once]");
    process.exitCode = 2;
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
