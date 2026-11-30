import * as XLSX from 'xlsx';
import { ParsedDateResult } from '../types/bhyt';

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function formatTimestampMs(
  ms: number,
  hasTime: boolean = true,
  hasSeconds: boolean = true
): string {
  const d = new Date(ms);
  const dd = pad2(d.getUTCDate());
  const mm = pad2(d.getUTCMonth() + 1);
  const yyyy = d.getUTCFullYear();
  if (!hasTime) {
    return `${dd}/${mm}/${yyyy}`;
  }
  const hh = pad2(d.getUTCHours());
  const min = pad2(d.getUTCMinutes());
  if (!hasSeconds) {
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  }
  const ss = pad2(d.getUTCSeconds());
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const test = new Date(Date.UTC(year, month - 1, day));
  return (
    test.getUTCFullYear() === year &&
    test.getUTCMonth() === month - 1 &&
    test.getUTCDate() === day
  );
}

function isValidTime(hour: number, minute: number, second: number): boolean {
  return (
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    second >= 0 &&
    second <= 59
  );
}

function buildValidResult(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  hasTime: boolean,
  hasSeconds: boolean,
  rawDisplay: string
): ParsedDateResult {
  if (!isValidCalendarDate(year, month, day) || !isValidTime(hour, minute, second)) {
    return {
      status: 'invalid_format',
      timestampMs: null,
      hasTime: false,
      hasSeconds: false,
      formatted: `Định dạng không hợp lệ (${rawDisplay})`,
      rawDisplay,
    };
  }
  const timestampMs = Date.UTC(year, month - 1, day, hour, minute, second);
  return {
    status: 'valid',
    timestampMs,
    hasTime,
    hasSeconds,
    formatted: formatTimestampMs(timestampMs, hasTime, hasSeconds),
    rawDisplay,
  };
}

/**
 * Parses Excel serial numbers, BHYT YYYYMMDDHHmm[ss], Vietnamese DD/MM/YYYY [HH:mm[:ss]],
 * and ISO YYYY-MM-DD [HH:mm[:ss]] strictly without ever confusing DD/MM and MM/DD,
 * and without ever filling missing values with current time or synthetic defaults.
 */
export function parseBhytDateTime(value: unknown): ParsedDateResult {
  if (value === null || value === undefined) {
    return {
      status: 'missing',
      timestampMs: null,
      hasTime: false,
      hasSeconds: false,
      formatted: '',
      rawDisplay: '',
    };
  }

  // Handle Date instance if ever passed directly (e.g., from tests)
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return {
        status: 'invalid_format',
        timestampMs: null,
        hasTime: false,
        hasSeconds: false,
        formatted: 'Định dạng ngày giờ không hợp lệ',
        rawDisplay: String(value),
      };
    }
    const ms = Date.UTC(
      value.getFullYear(),
      value.getMonth(),
      value.getDate(),
      value.getHours(),
      value.getMinutes(),
      value.getSeconds()
    );
    return {
      status: 'valid',
      timestampMs: ms,
      hasTime: true,
      hasSeconds: true,
      formatted: formatTimestampMs(ms, true, true),
      rawDisplay: value.toISOString(),
    };
  }

  // Handle numeric values: either BHYT numeric timestamp (YYYYMMDDHHmm / YYYYMMDDHHmmss / YYYYMMDD) or Excel serial date
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return {
        status: 'invalid_format',
        timestampMs: null,
        hasTime: false,
        hasSeconds: false,
        formatted: `Định dạng không hợp lệ (${String(value)})`,
        rawDisplay: String(value),
      };
    }

    const intStr = Number.isInteger(value) ? String(value) : '';
    if (intStr.length === 14 || intStr.length === 12 || intStr.length === 8) {
      return parseBhytDateTime(intStr);
    }

    // Excel serial date (typical range 1..2958465 for years 1900..9999)
    if (value > 0 && value < 2958466) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        const hasFraction = Math.abs(value - Math.floor(value)) > 1e-9;
        const hasSec = (parsed.S ?? 0) !== 0;
        return buildValidResult(
          parsed.y,
          parsed.m,
          parsed.d,
          parsed.H ?? 0,
          parsed.M ?? 0,
          parsed.S ?? 0,
          hasFraction || (parsed.H ?? 0) !== 0 || (parsed.M ?? 0) !== 0 || hasSec,
          true,
          String(value)
        );
      }
    }

    return {
      status: 'invalid_format',
      timestampMs: null,
      hasTime: false,
      hasSeconds: false,
      formatted: `Định dạng số không hợp lệ (${String(value)})`,
      rawDisplay: String(value),
    };
  }

  const rawStr = String(value).trim();
  if (rawStr === '' || rawStr.toLowerCase() === 'null' || rawStr.toLowerCase() === 'undefined') {
    return {
      status: 'missing',
      timestampMs: null,
      hasTime: false,
      hasSeconds: false,
      formatted: '',
      rawDisplay: rawStr,
    };
  }

  // 1. BHYT compact format: YYYYMMDDHHmmss (14 digits)
  const m14 = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(rawStr);
  if (m14) {
    return buildValidResult(
      Number(m14[1]),
      Number(m14[2]),
      Number(m14[3]),
      Number(m14[4]),
      Number(m14[5]),
      Number(m14[6]),
      true,
      true,
      rawStr
    );
  }

  // 2. BHYT compact format: YYYYMMDDHHmm (12 digits)
  const m12 = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(rawStr);
  if (m12) {
    return buildValidResult(
      Number(m12[1]),
      Number(m12[2]),
      Number(m12[3]),
      Number(m12[4]),
      Number(m12[5]),
      0,
      true,
      false,
      rawStr
    );
  }

  // 3. BHYT compact date: YYYYMMDD (8 digits)
  const m8 = /^(\d{4})(\d{2})(\d{2})$/.exec(rawStr);
  if (m8) {
    return buildValidResult(
      Number(m8[1]),
      Number(m8[2]),
      Number(m8[3]),
      0,
      0,
      0,
      false,
      false,
      rawStr
    );
  }

  // 4. Vietnamese DD/MM/YYYY or DD-MM-YYYY with optional HH:mm[:ss]
  const vnMatch =
    /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(
      rawStr
    );
  if (vnMatch) {
    const day = Number(vnMatch[1]);
    const month = Number(vnMatch[2]);
    const year = Number(vnMatch[3]);
    const hasTime = vnMatch[4] !== undefined;
    const hasSeconds = vnMatch[6] !== undefined;
    const hour = hasTime ? Number(vnMatch[4]) : 0;
    const minute = hasTime ? Number(vnMatch[5]) : 0;
    const second = hasSeconds ? Number(vnMatch[6]) : 0;
    return buildValidResult(year, month, day, hour, minute, second, hasTime, hasSeconds, rawStr);
  }

  // 5. Time-first Vietnamese: HH:mm[:ss] DD/MM/YYYY
  const timeFirstVn =
    /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s+(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(
      rawStr
    );
  if (timeFirstVn) {
    const hour = Number(timeFirstVn[1]);
    const minute = Number(timeFirstVn[2]);
    const hasSeconds = timeFirstVn[3] !== undefined;
    const second = hasSeconds ? Number(timeFirstVn[3]) : 0;
    const day = Number(timeFirstVn[4]);
    const month = Number(timeFirstVn[5]);
    const year = Number(timeFirstVn[6]);
    return buildValidResult(year, month, day, hour, minute, second, true, hasSeconds, rawStr);
  }

  // 6. ISO YYYY-MM-DD or YYYY/MM/DD with optional HH:mm[:ss]
  const isoMatch =
    /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(
      rawStr
    );
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const hasTime = isoMatch[4] !== undefined;
    const hasSeconds = isoMatch[6] !== undefined;
    const hour = hasTime ? Number(isoMatch[4]) : 0;
    const minute = hasTime ? Number(isoMatch[5]) : 0;
    const second = hasSeconds ? Number(isoMatch[6]) : 0;
    return buildValidResult(year, month, day, hour, minute, second, hasTime, hasSeconds, rawStr);
  }

  // 7. Pure numeric string (could be Excel serial stored as text)
  if (/^\d+(\.\d+)?$/.test(rawStr)) {
    const num = Number(rawStr);
    if (Number.isFinite(num) && num > 0 && num < 2958466) {
      return parseBhytDateTime(num);
    }
  }

  return {
    status: 'invalid_format',
    timestampMs: null,
    hasTime: false,
    hasSeconds: false,
    formatted: `Không xác định định dạng (${rawStr})`,
    rawDisplay: rawStr,
  };
}

export function formatDurationExact(ms: number): string {
  const absMs = Math.abs(ms);
  const totalSeconds = Math.floor(absMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ngày`);
  if (hours > 0 || days > 0) parts.push(`${hours} giờ`);
  if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes} phút`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds} giây`);
  return parts.join(' ');
}

export function isSameCalendarDay(msA: number, msB: number): boolean {
  const a = new Date(msA);
  const b = new Date(msB);
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

