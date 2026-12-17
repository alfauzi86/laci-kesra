import { getAdminSession } from "@/lib/admin-auth";
import {
  getTodayInputValue,
  isPermintaanStatus,
  normalizeTanggalParam,
  PERMINTAAN_STATUS_LABEL,
} from "@/lib/permintaan";
import { getPermintaanReport } from "@/lib/permintaan-repository";

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return new Response("Tidak memiliki akses.", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status")?.trim() ?? "";
  const status = isPermintaanStatus(rawStatus) ? rawStatus : undefined;
  const from = normalizeTanggalParam(searchParams.get("dari") ?? "");
  const to = normalizeTanggalParam(searchParams.get("sampai") ?? "");
  const employeeId = searchParams.get("pegawai")?.trim() ?? "";
  const rows = await getPermintaanReport({
    status,
    from: from || undefined,
    to: to || undefined,
    employeeId: employeeId || undefined,
  });

  const header = [
    "Nomor",
    "Tanggal",
    "Pegawai",
    "Status",
    "Kode Barang",
    "Nama Barang",
    "Jumlah",
    "Satuan",
    "Catatan",
  ];
  const lines = [header.map(csvCell).join(",")];

  for (const row of rows) {
    for (const item of row.items) {
      lines.push(
        [
          row.nomor,
          row.tanggal,
          row.employeeName,
          PERMINTAAN_STATUS_LABEL[row.status],
          item.kodeBarang,
          item.namaBarang,
          item.jumlah,
          item.satuan,
          row.catatan ?? "",
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }

  const today = getTodayInputValue();
  const csv = `\uFEFF${lines.join("\r\n")}`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-permintaan-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
