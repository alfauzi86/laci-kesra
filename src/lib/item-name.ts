export type ItemNameCandidate = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  stock: number;
  isActive: boolean;
};

/**
 * Bentuk pembanding nama barang: huruf kecil, tanpa aksen, tanda baca menjadi
 * spasi, dan spasi ganda dirapikan. Nama asli barang tidak diubah.
 */
export function normalizeItemName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function levenshteinDistance(first: string, second: string): number {
  if (first === second) {
    return 0;
  }

  if (!first.length) {
    return second.length;
  }

  if (!second.length) {
    return first.length;
  }

  let previous = Array.from({ length: second.length + 1 }, (_, index) => index);

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    const current = [firstIndex];

    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const substitutionCost =
        first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1;

      current[secondIndex] = Math.min(
        current[secondIndex - 1] + 1,
        previous[secondIndex] + 1,
        previous[secondIndex - 1] + substitutionCost,
      );
    }

    previous = current;
  }

  return previous[second.length];
}

/**
 * Deteksi ringan untuk nama yang mirip (salah ketik, urutan kata berbeda,
 * atau perbedaan kecil lain). Hanya untuk peringatan, bukan pemblokiran.
 */
export function isSimilarItemName(first: string, second: string): boolean {
  const normalizedFirst = normalizeItemName(first);
  const normalizedSecond = normalizeItemName(second);

  if (
    !normalizedFirst ||
    !normalizedSecond ||
    normalizedFirst === normalizedSecond
  ) {
    return false;
  }

  const firstTokens = normalizedFirst.split(" ");
  const secondTokens = normalizedSecond.split(" ");

  if (firstTokens.length === secondTokens.length) {
    const sortedFirst = [...firstTokens].sort().join(" ");
    const sortedSecond = [...secondTokens].sort().join(" ");

    if (sortedFirst === sortedSecond) {
      return true;
    }
  }

  const longestLength = Math.max(
    normalizedFirst.length,
    normalizedSecond.length,
  );
  const threshold = Math.max(
    1,
    Math.min(3, Math.floor(longestLength * 0.15)),
  );

  if (Math.abs(normalizedFirst.length - normalizedSecond.length) > threshold) {
    return false;
  }

  return (
    levenshteinDistance(normalizedFirst, normalizedSecond) <= threshold
  );
}

export type ItemNameConflictResult<T> = {
  /** Nama sama persis (setelah normalisasi) di kategori yang sama. */
  exact: T[];
  /** Nama sama persis di kategori lain. */
  sameNameOtherCategory: T[];
  /** Nama mirip yang tidak persis sama. */
  similar: T[];
};

export function findItemNameConflicts<
  T extends { id: string; name: string; categoryId: string },
>(
  items: readonly T[],
  input: { name: string; categoryId: string; excludeId?: string },
): ItemNameConflictResult<T> {
  const exact: T[] = [];
  const sameNameOtherCategory: T[] = [];
  const similar: T[] = [];
  const targetKey = normalizeItemName(input.name);

  if (!targetKey) {
    return { exact, sameNameOtherCategory, similar };
  }

  for (const item of items) {
    if (input.excludeId && item.id === input.excludeId) {
      continue;
    }

    const itemKey = normalizeItemName(item.name);

    if (!itemKey) {
      continue;
    }

    if (itemKey === targetKey) {
      if (item.categoryId === input.categoryId) {
        exact.push(item);
      } else {
        sameNameOtherCategory.push(item);
      }

      continue;
    }

    if (isSimilarItemName(targetKey, itemKey)) {
      similar.push(item);
    }
  }

  return { exact, sameNameOtherCategory, similar };
}
