import { Prisma } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import {
  formatNomorPermintaan,
  formatTanggalInput,
  getCurrentPeriod,
  isPermintaanStatus,
  parseTanggalInput,
  type PermintaanStatus,
} from "@/lib/permintaan";
import { prisma } from "@/lib/prisma";

export type CreatePermintaanInput = {
  tanggal: string;
  employeeId: string;
  items: { itemId: string; quantity: number }[];
};

export type CreatedPermintaan = {
  id: string;
  nomor: string;
};

const MAX_ITEMS_PER_REQUEST = 50;

function mapStatus(value: string): PermintaanStatus {
  return isPermintaanStatus(value) ? value : "MENUNGGU";
}

export async function createPermintaan(
  input: CreatePermintaanInput,
): Promise<CreatedPermintaan> {
  const tanggal = parseTanggalInput(input.tanggal);

  if (!tanggal) {
    throw new DomainError("Tanggal permintaan tidak valid.");
  }

  if (!input.employeeId) {
    throw new DomainError("Pilih nama pegawai terlebih dahulu.");
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new DomainError("Tambahkan minimal satu barang yang diminta.");
  }

  if (input.items.length > MAX_ITEMS_PER_REQUEST) {
    throw new DomainError(
      `Maksimal ${MAX_ITEMS_PER_REQUEST} jenis barang dalam satu permintaan.`,
    );
  }

  const seenItemIds = new Set<string>();

  for (const item of input.items) {
    if (!item || typeof item.itemId !== "string" || !item.itemId) {
      throw new DomainError("Data barang tidak valid.");
    }

    if (seenItemIds.has(item.itemId)) {
      throw new DomainError(
        "Barang yang sama tidak boleh ditambahkan lebih dari sekali.",
      );
    }

    seenItemIds.add(item.itemId);

    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 1_000_000
    ) {
      throw new DomainError("Jumlah barang harus bilangan bulat minimal 1.");
    }
  }

  const period = getCurrentPeriod();
  const itemIds = input.items.map((item) => item.itemId);

  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({
      where: { id: input.employeeId },
      select: { id: true, name: true, isActive: true },
    });

    if (!employee) {
      throw new DomainError("Pegawai tidak ditemukan.");
    }

    if (!employee.isActive) {
      throw new DomainError(
        "Pegawai sudah dinonaktifkan dan tidak dapat membuat permintaan.",
      );
    }

    const inventoryItems = await tx.item.findMany({
      where: { id: { in: itemIds } },
      select: {
        id: true,
        code: true,
        name: true,
        unit: true,
        stock: true,
        isActive: true,
      },
    });
    const itemById = new Map(inventoryItems.map((item) => [item.id, item]));

    for (const requested of input.items) {
      const item = itemById.get(requested.itemId);

      if (!item || !item.isActive) {
        throw new DomainError(
          "Salah satu barang yang dipilih sudah tidak tersedia.",
        );
      }

      if (requested.quantity > item.stock) {
        throw new DomainError(
          item.stock <= 0
            ? `Stok ${item.name} habis.`
            : `Jumlah ${item.name} melebihi sisa stok (${item.stock} ${item.unit}).`,
        );
      }
    }

    const counter = await tx.requestCounter.upsert({
      where: { period },
      create: { period, lastNumber: 1 },
      update: { lastNumber: { increment: 1 } },
    });
    const nomor = formatNomorPermintaan(period, counter.lastNumber);

    const created = await tx.permintaan.create({
      data: {
        nomor,
        tanggal,
        employeeId: employee.id,
        status: "MENUNGGU",
        items: {
          create: input.items.map((requested) => {
            const item = itemById.get(requested.itemId)!;

            return {
              itemId: item.id,
              namaBarang: item.name,
              kodeBarang: item.code,
              satuan: item.unit,
              jumlah: requested.quantity,
            };
          }),
        },
      },
      select: { id: true, nomor: true },
    });

    return created;
  });
}

export type PermintaanListFilters = {
  status?: PermintaanStatus;
  query?: string;
  from?: string;
  to?: string;
  employeeId?: string;
  page?: number;
  pageSize?: number;
};

export type PermintaanListItem = {
  id: string;
  nomor: string;
  tanggal: string;
  employeeName: string;
  itemCount: number;
  totalQuantity: number;
  status: PermintaanStatus;
  createdAt: string;
};

export type PermintaanListResult = {
  items: PermintaanListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

function buildPermintaanWhere(
  filters: PermintaanListFilters,
): Prisma.PermintaanWhereInput {
  const where: Prisma.PermintaanWhereInput = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.employeeId) {
    where.employeeId = filters.employeeId;
  }

  const query = filters.query?.trim();

  if (query) {
    where.OR = [
      { nomor: { contains: query } },
      { employee: { name: { contains: query } } },
    ];
  }

  const from = filters.from ? parseTanggalInput(filters.from) : null;
  const to = filters.to ? parseTanggalInput(filters.to) : null;

  if (from || to) {
    where.tanggal = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  return where;
}

export async function getPermintaanList(
  filters: PermintaanListFilters = {},
): Promise<PermintaanListResult> {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const where = buildPermintaanWhere(filters);
  const total = await prisma.permintaan.count({ where });
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);
  const page = Math.min(Math.max(filters.page ?? 1, 1), pageCount);
  const rows = await prisma.permintaan.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { nomor: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      employee: { select: { name: true } },
      items: { select: { jumlah: true } },
    },
  });

  return {
    items: rows.map((row) => ({
      id: row.id,
      nomor: row.nomor,
      tanggal: formatTanggalInput(row.tanggal),
      employeeName: row.employee.name,
      itemCount: row.items.length,
      totalQuantity: row.items.reduce((sum, item) => sum + item.jumlah, 0),
      status: mapStatus(row.status),
      createdAt: row.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize,
    pageCount,
  };
}

export type PermintaanDetailItem = {
  id: string;
  itemId: string;
  kodeBarang: string;
  namaBarang: string;
  satuan: string;
  jumlah: number;
  currentStock: number | null;
  itemIsActive: boolean;
};

export type PermintaanDetail = {
  id: string;
  nomor: string;
  tanggal: string;
  status: PermintaanStatus;
  catatan: string | null;
  processedAt: string | null;
  createdAt: string;
  employee: { id: string; name: string; isActive: boolean };
  items: PermintaanDetailItem[];
};

export async function getPermintaanDetail(
  id: string,
): Promise<PermintaanDetail | null> {
  const record = await prisma.permintaan.findUnique({
    where: { id },
    include: {
      employee: { select: { id: true, name: true, isActive: true } },
      items: {
        include: {
          item: { select: { stock: true, isActive: true } },
        },
      },
    },
  });

  if (!record) {
    return null;
  }

  return {
    id: record.id,
    nomor: record.nomor,
    tanggal: formatTanggalInput(record.tanggal),
    status: mapStatus(record.status),
    catatan: record.catatan,
    processedAt: record.processedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    employee: record.employee,
    items: record.items.map((item) => ({
      id: item.id,
      itemId: item.itemId,
      kodeBarang: item.kodeBarang,
      namaBarang: item.namaBarang,
      satuan: item.satuan,
      jumlah: item.jumlah,
      currentStock: item.item?.stock ?? null,
      itemIsActive: item.item?.isActive ?? false,
    })),
  };
}

export async function approvePermintaan(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const record = await tx.permintaan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!record) {
      throw new DomainError("Permintaan tidak ditemukan.");
    }

    if (record.status !== "MENUNGGU") {
      throw new DomainError(
        "Hanya permintaan berstatus Menunggu yang dapat disetujui.",
      );
    }

    const inventoryItems = await tx.item.findMany({
      where: { id: { in: record.items.map((item) => item.itemId) } },
      select: { id: true, name: true, unit: true, stock: true, isActive: true },
    });
    const itemById = new Map(inventoryItems.map((item) => [item.id, item]));

    for (const requested of record.items) {
      const item = itemById.get(requested.itemId);

      if (!item) {
        throw new DomainError(
          `Barang ${requested.namaBarang} sudah tidak ditemukan.`,
        );
      }

      if (!item.isActive) {
        throw new DomainError(
          `Barang ${item.name} sudah dinonaktifkan. Aktifkan kembali atau tolak permintaan ini.`,
        );
      }

      if (item.stock < requested.jumlah) {
        throw new DomainError(
          `Stok ${item.name} tidak mencukupi. Diminta ${requested.jumlah} ${requested.satuan}, sisa stok ${item.stock} ${requested.satuan}.`,
        );
      }
    }

    for (const requested of record.items) {
      const item = itemById.get(requested.itemId)!;

      await tx.item.update({
        where: { id: item.id },
        data: { stock: { decrement: requested.jumlah } },
      });

      await tx.stockMovement.create({
        data: {
          itemId: item.id,
          tipe: "PERMINTAAN",
          jumlah: -requested.jumlah,
          catatan: `Pengurangan untuk permintaan ${record.nomor}`,
          permintaanId: record.id,
        },
      });
    }

    await tx.permintaan.update({
      where: { id: record.id },
      data: { status: "DISETUJUI", processedAt: new Date() },
    });
  });
}

export async function rejectPermintaan(
  id: string,
  catatan: string,
): Promise<void> {
  const reason = catatan.trim();

  if (!reason) {
    throw new DomainError("Alasan penolakan wajib diisi.");
  }

  if (reason.length > 500) {
    throw new DomainError("Alasan penolakan maksimal 500 karakter.");
  }

  await prisma.$transaction(async (tx) => {
    const record = await tx.permintaan.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!record) {
      throw new DomainError("Permintaan tidak ditemukan.");
    }

    if (record.status !== "MENUNGGU") {
      throw new DomainError(
        "Hanya permintaan berstatus Menunggu yang dapat ditolak.",
      );
    }

    await tx.permintaan.update({
      where: { id: record.id },
      data: { status: "DITOLAK", catatan: reason, processedAt: new Date() },
    });
  });
}

export async function completePermintaan(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const record = await tx.permintaan.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!record) {
      throw new DomainError("Permintaan tidak ditemukan.");
    }

    if (record.status !== "DISETUJUI") {
      throw new DomainError(
        "Hanya permintaan berstatus Disetujui yang dapat diselesaikan.",
      );
    }

    await tx.permintaan.update({
      where: { id: record.id },
      data: { status: "SELESAI", processedAt: new Date() },
    });
  });
}

export type PermintaanTracking = {
  nomor: string;
  tanggal: string;
  status: PermintaanStatus;
  catatan: string | null;
  processedAt: string | null;
  items: {
    id: string;
    kodeBarang: string;
    namaBarang: string;
    satuan: string;
    jumlah: number;
  }[];
};

/** Data lacak publik tanpa identitas pemohon. */
export async function getPermintaanTracking(
  nomor: string,
): Promise<PermintaanTracking | null> {
  const record = await prisma.permintaan.findUnique({
    where: { nomor },
    select: {
      nomor: true,
      tanggal: true,
      status: true,
      catatan: true,
      processedAt: true,
      items: {
        select: {
          id: true,
          kodeBarang: true,
          namaBarang: true,
          satuan: true,
          jumlah: true,
        },
      },
    },
  });

  if (!record) {
    return null;
  }

  return {
    nomor: record.nomor,
    tanggal: formatTanggalInput(record.tanggal),
    status: mapStatus(record.status),
    catatan: record.catatan,
    processedAt: record.processedAt?.toISOString() ?? null,
    items: record.items,
  };
}

export type PermintaanStatusCounts = Record<PermintaanStatus, number>;

export async function getPermintaanStatusCounts(): Promise<PermintaanStatusCounts> {
  const groups = await prisma.permintaan.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const counts: PermintaanStatusCounts = {
    MENUNGGU: 0,
    DISETUJUI: 0,
    DITOLAK: 0,
    SELESAI: 0,
  };

  for (const group of groups) {
    if (isPermintaanStatus(group.status)) {
      counts[group.status] = group._count._all;
    }
  }

  return counts;
}

export type PermintaanReportRow = {
  id: string;
  nomor: string;
  tanggal: string;
  employeeName: string;
  status: PermintaanStatus;
  catatan: string | null;
  items: {
    kodeBarang: string;
    namaBarang: string;
    satuan: string;
    jumlah: number;
  }[];
};

export async function getPermintaanReport(
  filters: Pick<PermintaanListFilters, "status" | "from" | "to" | "employeeId">,
): Promise<PermintaanReportRow[]> {
  const where = buildPermintaanWhere(filters);
  const rows = await prisma.permintaan.findMany({
    where,
    orderBy: [{ tanggal: "desc" }, { nomor: "desc" }],
    include: {
      employee: { select: { name: true } },
      items: {
        select: {
          kodeBarang: true,
          namaBarang: true,
          satuan: true,
          jumlah: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    nomor: row.nomor,
    tanggal: formatTanggalInput(row.tanggal),
    employeeName: row.employee.name,
    status: mapStatus(row.status),
    catatan: row.catatan,
    items: row.items,
  }));
}
