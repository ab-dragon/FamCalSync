export interface Config {
  /** Secret iCal address of the Family calendar. Never log this. */
  icsUrl: string;
  /** Path of the calendar file to keep up to date. */
  output: string;
  intervalSeconds: number;
  timeoutSeconds: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const icsUrl = required(env, "FAMCALSYNC_ICS_URL");
  if (!/^https:\/\//.test(icsUrl)) {
    throw new Error("FAMCALSYNC_ICS_URL must be an https:// address");
  }
  return {
    icsUrl,
    output: required(env, "FAMCALSYNC_OUTPUT"),
    intervalSeconds: positiveInt(env, "FAMCALSYNC_INTERVAL_SECONDS", 300),
    timeoutSeconds: positiveInt(env, "FAMCALSYNC_TIMEOUT_SECONDS", 30),
  };
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is not set (see .env.example)`);
  return value;
}

function positiveInt(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive whole number`);
  return n;
}
