export type CategoryOption = {
  slug: string;
  name: string;
};

export type CategoryFilter = string;
export type CategorySlug = string;

export const STOCK_STATUSES = ["tersedia", "menipis", "habis"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];
export type StockStatusFilter = StockStatus | "semua";

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  tersedia: "Tersedia",
  menipis: "Menipis",
  habis: "Habis",
};

export type InventoryItem = {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryName: string;
  unit: string;
  stock: number;
  minStock: number;
  description: string;
  isActive: boolean;
  updatedAt: string;
};

export type DashboardFilters = {
  query: string;
  category: CategoryFilter;
  status: StockStatusFilter;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;
export type SearchParamsPromise = Promise<RawSearchParams>;

const MAX_QUERY_LENGTH = 80;

export function isStockStatus(value: string | undefined): value is StockStatus {
  return STOCK_STATUSES.some((status) => status === value);
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseDashboardFilters(
  params: RawSearchParams,
  categories: readonly CategoryOption[],
): DashboardFilters {
  const rawQuery = firstValue(params.q) ?? "";
  const rawCategory = firstValue(params.kategori);
  const rawStatus = firstValue(params.status);
  const validCategory =
    rawCategory && categories.some((category) => category.slug === rawCategory)
      ? rawCategory
      : "semua";

  return {
    query: rawQuery.trim().slice(0, MAX_QUERY_LENGTH),
    category: validCategory,
    status: isStockStatus(rawStatus) ? rawStatus : "semua",
  };
}

export function buildDashboardHref(filters: DashboardFilters): string {
  const params = new URLSearchParams();
  const query = filters.query.trim();

  if (query) {
    params.set("q", query);
  }

  if (filters.category !== "semua") {
    params.set("kategori", filters.category);
  }

  if (filters.status !== "semua") {
    params.set("status", filters.status);
  }

  const queryString = params.toString();
  return queryString ? `/?${queryString}` : "/";
}

export function hasActiveFilters(filters: DashboardFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.category !== "semua" ||
    filters.status !== "semua"
  );
}

export function getStockStatus(item: InventoryItem): StockStatus {
  if (item.stock <= 0) {
    return "habis";
  }

  if (item.stock <= item.minStock) {
    return "menipis";
  }

  return "tersedia";
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function matchesQuery(item: InventoryItem, normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }

  const searchableText = normalizeSearchText(
    [item.name, item.code, item.description, item.categoryName].join(" "),
  );

  return normalizedQuery
    .split(" ")
    .every((term) => searchableText.includes(term));
}

export function filterInventory<T extends InventoryItem>(
  items: T[],
  filters: DashboardFilters,
): T[] {
  const normalizedQuery = normalizeSearchText(filters.query);

  return items.filter((item) => {
    if (!matchesQuery(item, normalizedQuery)) {
      return false;
    }

    if (filters.category !== "semua" && item.category !== filters.category) {
      return false;
    }

    if (filters.status !== "semua" && getStockStatus(item) !== filters.status) {
      return false;
    }

    return true;
  });
}

export function getLatestUpdatedAt(items: InventoryItem[]): string | null {
  let latest: { iso: string; timestamp: number } | null = null;

  for (const item of items) {
    const timestamp = Date.parse(item.updatedAt);

    if (Number.isNaN(timestamp)) {
      continue;
    }

    if (!latest || timestamp > latest.timestamp) {
      latest = { iso: item.updatedAt, timestamp };
    }
  }

  return latest?.iso ?? null;
}
