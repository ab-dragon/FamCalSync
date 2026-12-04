export interface CalendarSummary {
  eventCount: number;
}

/**
 * Checks that a downloaded body really is an iCalendar file, so an error page or a
 * truncated download never replaces the last good calendar file.
 */
export function validateCalendar(body: string): CalendarSummary {
  const text = body.replace(/^﻿/, "").trim();
  if (!text.startsWith("BEGIN:VCALENDAR")) {
    throw new Error("download is not a calendar (missing BEGIN:VCALENDAR)");
  }
  if (!text.endsWith("END:VCALENDAR")) {
    throw new Error("download looks truncated (missing END:VCALENDAR)");
  }
  if (!/^VERSION:2\.0\r?$/m.test(text)) {
    throw new Error("download is not an iCalendar 2.0 file");
  }
  const begins = text.match(/^BEGIN:VEVENT\r?$/gm)?.length ?? 0;
  const ends = text.match(/^END:VEVENT\r?$/gm)?.length ?? 0;
  if (begins !== ends) {
    throw new Error(`download is malformed (${begins} BEGIN:VEVENT vs ${ends} END:VEVENT)`);
  }
  return { eventCount: begins };
}
