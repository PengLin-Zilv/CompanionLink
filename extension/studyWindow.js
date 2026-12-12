import { ExportError } from "./errors.js";

export function createStudyWindow({
  startDate,
  endDate,
  submittedAt = new Date(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
}) {
  const start = parseDateInput(startDate, { missing: "FORM-FROM-MISSING", invalid: "FORM-FROM-INVALID" });
  const end = parseDateInput(endDate, { missing: "FORM-TO-MISSING", invalid: "FORM-TO-INVALID" });
  const submittedAtMs = parseTimestamp(submittedAt);

  if (start.iso > end.iso) {
    throw new ExportError("FORM-DATE-ORDER");
  }
  if (end.iso > zonedDateString(submittedAtMs, timeZone)) {
    throw new ExportError("FORM-DATE-FUTURE");
  }

  const startMs = startOfZonedDate(start, timeZone);
  const selectedEndMs = startOfZonedDate(nextCalendarDate(end), timeZone);
  const endMs = Math.min(selectedEndMs, submittedAtMs);

  return {
    timeZone,
    startMs,
    endMs,
    includes(timestamp) {
      const timestampMs = parseTimestamp(timestamp);
      return startMs <= timestampMs && timestampMs < endMs;
    },
    isOlderThanStart(timestamp) {
      return parseTimestamp(timestamp) < startMs;
    }
  };
}

function startOfZonedDate({ year, month, day }, timeZone) {
  const targetMs = utcTimestamp(year, month, day);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  const dayMs = 24 * 60 * 60 * 1000;
  let lowerMs = targetMs - dayMs;
  let upperMs = targetMs + dayMs;

  // Find the first instant of the local date, even when midnight is skipped.
  while (lowerMs < upperMs) {
    const candidateMs = Math.floor((lowerMs + upperMs) / 2);
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(candidateMs))
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)])
    );
    const observedDateMs = utcTimestamp(parts.year, parts.month, parts.day);

    if (observedDateMs < targetMs) {
      lowerMs = candidateMs + 1;
    } else {
      upperMs = candidateMs;
    }
  }

  return lowerMs;
}

// Takes the date's two error codes, so each field has its own.
function parseDateInput(value, { missing, invalid }) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ExportError(missing);
  }

  // Without a match, the parts are undefined, which no date has.
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [year, month, day] = match ? match.slice(1).map(Number) : [];
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  if (
    !match ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new ExportError(invalid);
  }

  return { year, month, day, iso: value };
}

function nextCalendarDate({ year, month, day }) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day + 1);
  date.setUTCHours(0, 0, 0, 0);

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  };
}

function zonedDateString(timestampMs, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(timestampMs))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Guards CompanionLink's own code: clients check message times first, and the submit
// time is the click's. It quotes nothing, and the window shows an INTERNAL code for it.
function parseTimestamp(timestamp) {
  const timestampMs = new Date(timestamp).getTime();

  if (Number.isNaN(timestampMs)) {
    throw new Error("Invalid timestamp.");
  }

  return timestampMs;
}

function utcTimestamp(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.getTime();
}
