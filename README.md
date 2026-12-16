# LACI KESRA

**Layanan Administrasi dan Catatan Inventaris Kesra** — halaman publik ketersediaan barang habis pakai untuk Bagian Kesejahteraan Rakyat Kabupaten Kediri.

Tahap saat ini adalah daftar read-only tanpa login, menggunakan **data contoh** di dalam kode. Tujuannya agar pegawai dapat mengecek sisa stok sebelum mengajukan permintaan melalui petugas.

## Menjalankan proyek

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

```bash
npm run lint    # ESLint
npm run build   # build produksi
npm run start   # menjalankan hasil build
```

## Fitur

- Pencarian berdasarkan nama, kode, deskripsi, atau kategori barang
- Tab status: Semua, Tersedia, Menipis, Habis
- Dropdown filter kategori
- Tab status dan filter kategori menempel di atas layar saat daftar digulir
- Filter tersimpan di URL (`?q=&kategori=&status=`), misalnya `/?q=pulpen&status=menipis`
- Ringkasan jumlah barang Tersedia, Menipis, dan Habis
- Daftar ringkas dengan nama barang, kode dan kategori, sisa stok, serta status berbentuk pill
- Jumlah hasil, tombol Reset saat filter aktif, empty state dengan tombol hapus filter
- Header ringkas yang menempel saat halaman digulir
- Tombol “Buat Permintaan” menuju halaman `/permintaan` (isi masih placeholder)
- Penanda “Data contoh” di atas judul dan footer
- Animasi masuk yang halus dan otomatis nonaktif saat `prefers-reduced-motion` aktif
- Mobile-first: tombol dan kolom pencarian minimal 44px, teks utama 15–17px, input 16px agar tidak memicu zoom di iOS

Status stok tidak disimpan di data, melainkan dihitung dari `stock` dan `minStock`:

| Status   | Kondisi                        |
| -------- | ------------------------------ |
| Tersedia | `stock > minStock`             |
| Menipis  | `0 < stock <= minStock`        |
| Habis    | `stock <= 0`                   |

## Struktur

```text
src/
  app/
    layout.tsx               # font, metadata, viewport
    page.tsx                 # judul, ringkasan, tombol permintaan, pencarian, dan daftar
    permintaan/page.tsx      # halaman permintaan (placeholder)
    globals.css              # token warna, animasi, dan gaya dasar
  components/
    brand.tsx                # logo laci dan wordmark LACI KESRA
    site-header.tsx          # header sticky ringkas
    site-footer.tsx
    dashboard/
      search-form.tsx        # client component pencarian (fallback GET)
      filter-bar.tsx         # tab status (Link) + wrapper kategori
      category-select.tsx    # dropdown kategori (client)
      stock-summary.tsx      # ringkasan status stok
      inventory-list.tsx     # daftar barang ringkas
      empty-state.tsx
      dashboard-content.tsx  # server component: filter, hasil, reset, keterangan
      loading-skeletons.tsx  # fallback Suspense
  data/
    inventory.ts             # 24 barang aktif + 2 arsip nonaktif (contoh)
  lib/
    inventory.ts             # tipe, aturan status, filter, URL
    inventory-repository.ts  # satu-satunya pintu akses data
    format.ts                # format angka dan tanggal Indonesia
    utils.ts
```

### Aturan data

- Data contoh terdiri dari 24 barang aktif dan 2 baris nonaktif. Repository hanya mengembalikan barang aktif, sehingga daftar selalu berisi 24 barang.
- Baris nonaktif berguna untuk memastikan filter `isActive` di repository tetap bekerja saat data diganti.
- Status, jumlah hasil, dan tanggal pembaruan dihitung dari data — tidak ada angka yang di-hardcode di komponen.

## Mengganti data contoh ke Prisma + PostgreSQL

UI tidak pernah mengimpor `src/data/inventory.ts` secara langsung. Semua akses lewat `getInventoryItems()` di `src/lib/inventory-repository.ts`.

Bentuk `InventoryItem` di `src/lib/inventory.ts` sudah disiapkan agar sejajar dengan model Prisma:

```prisma
model Item {
  id          String   @id @default(cuid())
  code        String   @unique
  name        String
  category    String
  unit        String
  stock       Int      @default(0)
  minStock    Int      @default(0)
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

Langkah lanjutan saat menghubungkan database:

1. Tambahkan Prisma dan PostgreSQL (misalnya Neon/Supabase melalui Vercel Marketplace).
2. Buat `prisma/schema.prisma` dan migrasi awal.
3. Ganti isi `getInventoryItems()` dengan query Prisma `item.findMany({ where: { isActive: true } })`.
4. Simpan koneksi memakai koneksi ber-pooling untuk runtime serverless Vercel, dan gunakan koneksi langsung untuk migrasi.
5. Jalankan migrasi di luar proses build (CI atau sekali jalan), lalu deploy ke Vercel.

Pada tahap ini belum ada dependensi database, environment variable, atau kredensial yang diperlukan. Halaman utama memakai Partial Prerender: kerangka halaman bersifat statis, sedangkan pencarian dan daftar barang dialirkan sesuai `searchParams`.

## Catatan keamanan

- Halaman hanya-baca, tanpa login, tanpa API mutasi.
- Jangan menampilkan harga, vendor, lokasi penyimpanan detail, atau data pemohon di halaman publik.
- Jika data asli nanti dianggap sensitif, tambahkan autentikasi atau pembatasan akses sebelum mengganti data contoh.
