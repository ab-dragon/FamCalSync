import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";

const base = { FAMCALSYNC_ICS_URL: "https://example.test/x.ics", FAMCALSYNC_OUTPUT: "/x.ics" };

describe("loadConfig", () => {
  it("applies defaults", () => {
    expect(loadConfig(base)).toMatchObject({ intervalSeconds: 300, timeoutSeconds: 30 });
  });
  it("requires the url and output", () => {
    expect(() => loadConfig({ FAMCALSYNC_OUTPUT: "/x" })).toThrow(/FAMCALSYNC_ICS_URL/);
    expect(() => loadConfig({ FAMCALSYNC_ICS_URL: base.FAMCALSYNC_ICS_URL })).toThrow(/OUTPUT/);
  });
  it("refuses plain http", () => {
    expect(() => loadConfig({ ...base, FAMCALSYNC_ICS_URL: "http://x" })).toThrow(/https/);
  });
  it("rejects a bad interval", () => {
    expect(() => loadConfig({ ...base, FAMCALSYNC_INTERVAL_SECONDS: "0" })).toThrow(/positive/);
  });
});
