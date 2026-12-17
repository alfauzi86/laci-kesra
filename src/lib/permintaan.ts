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

const NOMOR_PERMINTAAN_STORAGE_KEY = "laci-kesra:nomor-permintaan";
const JAKARTA_TIME_ZONE = "Asia/Jakarta";

type NomorPermintaanState = {
  period: string;
  sequence: number;
};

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

function isNomorPermintaanState(value: unknown): value is NomorPermintaanState {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const state = value as Record<string, unknown>;

  return (
    typeof state.period === "string" &&
    /^\d{4}-\d{2}$/.test(state.period) &&
    typeof state.sequence === "number" &&
    Number.isInteger(state.sequence) &&
    state.sequence > 0
  );
}

function readNomorPermintaanState(): NomorPermintaanState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(NOMOR_PERMINTAAN_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    return isNomorPermintaanState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeNomorPermintaanState(state: NomorPermintaanState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      NOMOR_PERMINTAAN_STORAGE_KEY,
      JSON.stringify(state),
    );
  } catch {
    // Penyimpanan browser bisa tidak tersedia (mode privat, kuota penuh).
    // Formulir tetap berjalan dengan nomor yang dibuat saat halaman dibuka.
  }
}

/**
 * Nomor untuk permintaan yang sedang diisi.
 * Nomor yang sama dipakai lagi saat halaman dimuat ulang pada bulan berjalan.
 */
export function getOrCreateNomorPermintaan(date = new Date()): string {
  const period = getCurrentPeriod(date);
  const state = readNomorPermintaanState();

  if (state && state.period === period) {
    return formatNomorPermintaan(period, state.sequence);
  }

  const nextState: NomorPermintaanState = { period, sequence: 1 };
  writeNomorPermintaanState(nextState);

  return formatNomorPermintaan(period, nextState.sequence);
}

/**
 * Nomor urut berikutnya untuk bulan berjalan.
 * Disiapkan untuk dipakai saat tombol kirim permintaan sudah tersedia.
 */
export function issueNextNomorPermintaan(date = new Date()): string {
  const period = getCurrentPeriod(date);
  const state = readNomorPermintaanState();
  const sequence =
    state && state.period === period ? state.sequence + 1 : 1;
  const nextState: NomorPermintaanState = { period, sequence };
  writeNomorPermintaanState(nextState);

  return formatNomorPermintaan(period, sequence);
}

/*
 * Nilai nomor dan tanggal bergantung pada browser (localStorage dan waktu
 * sekarang), sehingga tidak boleh dibaca saat render di server. Snapshot
 * berikut dipakai bersama `useSyncExternalStore`: server memakai nilai null,
 * lalu browser mengisi nilai sebenarnya setelah hidrasi.
 */
let nomorSnapshot: string | null = null;
let todaySnapshot: string | null = null;

export function subscribeToPermintaanValues(): () => void {
  return () => {};
}

export function getNomorPermintaanSnapshot(): string | null {
  nomorSnapshot ??= getOrCreateNomorPermintaan();

  return nomorSnapshot;
}

export function getNomorPermintaanServerSnapshot(): string | null {
  return null;
}

export function getTodaySnapshot(): string | null {
  todaySnapshot ??= getTodayInputValue();

  return todaySnapshot;
}

export function getTodayServerSnapshot(): string | null {
  return null;
}
