import { describe, expect, it } from "vitest";
import { validateCalendar } from "./validate.ts";

const cal = (body: string) =>
  `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:test\r\n${body}END:VCALENDAR\r\n`;
const event = "BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Swimming\r\nEND:VEVENT\r\n";

describe("validateCalendar", () => {
  it("accepts a calendar and counts events", () => {
    expect(validateCalendar(cal(event + event))).toEqual({ eventCount: 2 });
  });
  it("accepts an empty calendar", () => {
    expect(validateCalendar(cal(""))).toEqual({ eventCount: 0 });
  });
  it("accepts a leading BOM and LF line endings", () => {
    expect(validateCalendar("﻿" + cal(event).replaceAll("\r\n", "\n")).eventCount).toBe(1);
  });
  it("rejects an HTML error page", () => {
    expect(() => validateCalendar("<html>Sign in</html>")).toThrow(/not a calendar/);
  });
  it("rejects a truncated download", () => {
    expect(() => validateCalendar(cal(event).slice(0, 60))).toThrow(/truncated/);
  });
  it("rejects unbalanced events", () => {
    expect(() => validateCalendar(cal("BEGIN:VEVENT\r\nUID:1\r\n"))).toThrow(/malformed/);
  });
  it("rejects a missing version", () => {
    expect(() => validateCalendar("BEGIN:VCALENDAR\r\nEND:VCALENDAR")).toThrow(/2\.0/);
  });
});
