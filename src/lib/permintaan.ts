export type Employee = {
  id: string;
  name: string;
  isActive: boolean;
};

export type PermintaanItem = {
  id: string;
  itemId: string;
  name: string;
  unit: string;
  quantity: number;
};

export const NOMOR_PERMINTAAN_PREFIX = "PRM";

export const PERMINTAAN_STATUSES = [
  "MENUNGGU",
  "DISETUJUI",
  "DITOLAK",
  "SELESAI",
] as const;

export type PermintaanStatus = (typeof PERMINTAAN_STATUSES)[number];

export const PERMINTAAN_STATUS_LABEL: Record<PermintaanStatus, string> = {
  MENUNGGU: "Menunggu",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
  SELESAI: "Selesai",
};

export function isPermintaanStatus(
  value: string | undefined,
): value is PermintaanStatus {
  return PERMINTAAN_STATUSES.some((status) => status === value);
}

const JAKARTA_TIME_ZONE = "Asia/Jakarta";
const TANGGAL_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const NOMOR_PATTERN = /^PRM-(\d{4})-(\d{2})-\d{4}$/;

function getJakartaDateParts(date: Date): {
  year: string;
  month: string;
  day: string;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const valueOf = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: valueOf("year"),
    month: valueOf("month"),
    day: valueOf("day"),
  };
}

/** Tanggal hari ini (zona Asia/Jakarta) dalam format `YYYY-MM-DD` untuk input date. */
export function getTodayInputValue(date = new Date()): string {
  const { year, month, day } = getJakartaDateParts(date);

  return `${year}-${month}-${day}`;
}

/** Periode bulan berjalan (zona Asia/Jakarta) dalam format `YYYY-MM`. */
export function getCurrentPeriod(date = new Date()): string {
  const { year, month } = getJakartaDateParts(date);

  return `${year}-${month}`;
}

/** Contoh hasil: `PRM-2026-12-0001`. */
export function formatNomorPermintaan(
  period: string,
  sequence: number,
): string {
  return `${NOMOR_PERMINTAAN_PREFIX}-${period}-${String(sequence).padStart(4, "0")}`;
}

/** Parse `YYYY-MM-DD` menjadi Date pada tengah malam UTC. Mengembalikan null jika tidak valid. */
export function parseTanggalInput(value: string): Date | null {
  const match = TANGGAL_INPUT_PATTERN.exec(value.trim());

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

/** Format Date (tersimpan pada tengah malam UTC) menjadi `YYYY-MM-DD`. */
export function formatTanggalInput(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function normalizeNomorPermintaan(value: string): string {
  return value.trim().toUpperCase().slice(0, 40);
}

export function isValidNomorPermintaanFormat(value: string): boolean {
  return NOMOR_PATTERN.test(value);
}

export function normalizeTanggalParam(value: string | undefined): string {
  if (!value) {
    return "";
  }

  const parsed = parseTanggalInput(value);
  return parsed ? formatTanggalInput(parsed) : "";
}

/*
 * Tanggal hari ini bergantung pada waktu sekarang, sehingga tidak boleh dibaca
 * saat render di server. Snapshot berikut dipakai bersama `useSyncExternalStore`:
 * server memakai nilai null, lalu browser mengisi nilai sebenarnya setelah hidrasi.
 */
let todaySnapshot: string | null = null;

export function subscribeToPermintaanValues(): () => void {
  return () => {};
}

export function getTodaySnapshot(): string | null {
  todaySnapshot ??= getTodayInputValue();

  return todaySnapshot;
}

export function getTodayServerSnapshot(): string | null {
  return null;
}
