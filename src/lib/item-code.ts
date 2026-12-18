export const ITEM_CODE_MAX_LENGTH = 30;

const CODE_PREFIX_PATTERN = /^[A-Z0-9]{2,5}$/;

/** Kode barang selalu disimpan dalam huruf kapital tanpa spasi di ujung. */
export function normalizeItemCode(code: string): string {
  return code.trim().toUpperCase();
}

export function normalizeCodePrefix(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidCodePrefix(value: string): boolean {
  return CODE_PREFIX_PATTERN.test(value);
}

/**
 * Saran prefix dari nama kategori, mis. "Alat Tulis Kantor" -> "ATK",
 * "Kertas" -> "KER". Admin tetap dapat mengubahnya.
 */
export function suggestCodePrefix(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .match(/[A-Z0-9]+/g);

  if (!words || words.length === 0) {
    return "";
  }

  if (words.length === 1) {
    return words[0].slice(0, 3);
  }

  let prefix = words
    .slice(0, 3)
    .map((word) => word[0])
    .join("");

  if (prefix.length < 3) {
    prefix += words[0].slice(1, 3 - prefix.length + 1);
  }

  return prefix.slice(0, 3);
}

export function formatItemCode(prefix: string, sequence: number): string {
  const number = Math.max(Math.trunc(sequence), 0);
  const width = number >= 1000 ? String(number).length : 3;

  return `${normalizeCodePrefix(prefix)}-${String(number).padStart(width, "0")}`;
}

function getHighestSequence(prefix: string, codes: Iterable<string>): number {
  const normalizedPrefix = normalizeCodePrefix(prefix);
  let highest = 0;

  for (const rawCode of codes) {
    const code = normalizeItemCode(rawCode);
    const match = new RegExp(`^${normalizedPrefix}-(\\d+)$`).exec(code);

    if (!match) {
      continue;
    }

    const sequence = Number(match[1]);

    if (Number.isSafeInteger(sequence) && sequence > highest) {
      highest = sequence;
    }
  }

  return highest;
}

/** Kode berikutnya untuk prefix tertentu, mis. `ATK-001` -> `ATK-002`. */
export function getNextItemCode(
  prefix: string,
  existingCodes: Iterable<string>,
): string {
  return formatItemCode(prefix, getHighestSequence(prefix, existingCodes) + 1);
}

type CategoryPrefixSource = {
  id: string;
  codePrefix: string;
};

type CodedItemSource = {
  categoryId: string;
  code: string;
};

/** Peta `categoryId -> kode berikutnya` untuk pratinjau di formulir tambah barang. */
export function buildNextItemCodeMap(
  categories: readonly CategoryPrefixSource[],
  items: readonly CodedItemSource[],
): Record<string, string> {
  const codesByCategory = new Map<string, string[]>();

  for (const item of items) {
    const codes = codesByCategory.get(item.categoryId);

    if (codes) {
      codes.push(item.code);
    } else {
      codesByCategory.set(item.categoryId, [item.code]);
    }
  }

  const nextCodes: Record<string, string> = {};

  for (const category of categories) {
    nextCodes[category.id] = getNextItemCode(
      category.codePrefix,
      codesByCategory.get(category.id) ?? [],
    );
  }

  return nextCodes;
}
