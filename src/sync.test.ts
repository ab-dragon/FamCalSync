import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { statusPath, syncOnce, type SyncStatus } from "./sync.ts";

const GOOD =
  "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:1\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";

let reply: { status: number; body: string; delayMs?: number };
let server: Server;
let baseUrl: string;
let dir: string;
let output: string;

beforeAll(async () => {
  server = createServer((_req, res) => {
    setTimeout(() => {
      res.writeHead(reply.status, { "content-type": "text/calendar" });
      res.end(reply.body);
    }, reply.delayMs ?? 0);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "famcalsync-"));
  output = join(dir, "family.ics");
  reply = { status: 200, body: GOOD };
  return () => rm(dir, { recursive: true, force: true });
});

const secretUrl = () => `${baseUrl}/calendar/ical/private-SECRET/basic.ics`;
const sync = (timeoutSeconds = 5) => syncOnce({ icsUrl: secretUrl(), output, timeoutSeconds });
const status = async () => JSON.parse(await readFile(statusPath(output), "utf8")) as SyncStatus;

describe("syncOnce", () => {
  it("writes the calendar file and a status file", async () => {
    expect(await sync()).toEqual({ ok: true, eventCount: 1, bytes: GOOD.length });
    expect(await readFile(output, "utf8")).toBe(GOOD);
    expect(await status()).toMatchObject({
      lastError: null,
      consecutiveFailures: 0,
      eventCount: 1,
    });
  });

  it("keeps the last good calendar file when the download is not a calendar", async () => {
    await sync();
    reply = { status: 200, body: "<html>oops</html>" };
    const result = await sync();
    expect(result.ok).toBe(false);
    expect(await readFile(output, "utf8")).toBe(GOOD);
    const s = await status();
    expect(s.consecutiveFailures).toBe(1);
    expect(s.lastSuccessAt).not.toBeNull();
    expect(s.lastError).toMatch(/not a calendar/);
  });

  it("keeps the last good calendar file on a server error and counts failures", async () => {
    await sync();
    reply = { status: 404, body: "Not Found" };
    await sync();
    await sync();
    expect(await readFile(output, "utf8")).toBe(GOOD);
    expect((await status()).consecutiveFailures).toBe(2);
  });

  it("gives up after the timeout", async () => {
    reply = { status: 200, body: GOOD, delayMs: 2000 };
    expect(await sync(1)).toEqual({ ok: false, error: "download timed out" });
  });

  it("never reveals the secret address in errors or status", async () => {
    const result = await syncOnce({
      icsUrl: "https://unreachable.invalid/calendar/ical/private-SECRET/basic.ics",
      output,
      timeoutSeconds: 5,
    });
    expect(result.ok).toBe(false);
    const leaked = (text: string) => text.toLowerCase().includes("secret");
    expect(leaked(JSON.stringify(result))).toBe(false);
    expect(leaked(await readFile(statusPath(output), "utf8"))).toBe(false);
  });

  it("leaves no temp files behind", async () => {
    await sync();
    reply = { status: 200, body: "junk" };
    await sync();
    expect((await readdir(dir)).sort()).toEqual(["family.ics", "family.ics.status.json"]);
  });
});
