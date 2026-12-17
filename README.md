# LACI KESRA

**Layanan Administrasi dan Catatan Inventaris Kesra** — halaman publik ketersediaan barang habis pakai untuk Bagian Kesejahteraan Rakyat Kabupaten Kediri.

Halaman publik berupa daftar read-only yang dapat diakses tanpa login, menggunakan **data contoh** di dalam kode. Tujuannya agar pegawai dapat mengecek sisa stok sebelum mengajukan permintaan melalui petugas.

Halaman admin dilindungi login satu akun. Kredensial admin tidak disimpan dalam bentuk teks biasa; username dan password disimpan sebagai hash `scrypt` di environment variable.

## Menjalankan proyek

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

```bash
npm run lint       # ESLint
npm run build      # build produksi
npm run start      # menjalankan hasil build
npm run admin:hash # membuat hash kredensial admin
```

## Login admin

1. Salin `.env.example` menjadi `.env.local`.
2. Jalankan `npm run admin:hash`, lalu masukkan username dan password admin. Password tidak ditampilkan saat diketik.
3. Salin tiga nilai yang dihasilkan ke `.env.local`:
   - `ADMIN_USERNAME_HASH` — hash username yang sudah dinormalisasi (trim dan huruf kecil)
   - `ADMIN_PASSWORD_HASH` — hash password
   - `ADMIN_SESSION_SECRET` — kunci acak 32 byte untuk menandatangani cookie sesi
4. Jalankan ulang server pengembangan.

Halaman yang tersedia:

- `/admin/login` — form login admin
- `/admin` — halaman admin, hanya dapat diakses dengan sesi yang valid

Catatan keamanan:

- Password tidak dienkripsi dua arah, melainkan di-hash satu arah dengan `scrypt` dan salt acak. Verifikasi dilakukan dengan pencocokan hash secara timing-safe.
- Jangan menulis username, password, atau nilai hash asli ke repository. `.env.local` sudah diabaikan Git.
- Jika environment variable belum diatur atau tidak valid, login gagal tertutup dan tidak memakai kredensial default.
- Sesi disimpan di cookie `HttpOnly` bertanda tangan HMAC, berlaku 8 jam, dengan `SameSite=Lax` dan `Secure` di produksi. Logout menghapus cookie tersebut.
- Percobaan login yang gagal dibatasi secara best-effort di memori (8 percobaan per 15 menit per IP). Pembatasan ini tidak dibagi antar-instance serverless.
- Untuk produksi, atur ketiga environment variable tersebut di platform hosting, lalu jalankan ulang `npm run admin:hash` jika kredensial atau kunci sesi ingin diganti.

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
- Tombol “Buat Permintaan” di header menuju halaman `/permintaan`
- Formulir permintaan di `/permintaan`:
  - Nomor permintaan terisi otomatis dengan pola `PRM-YYYY-MM-NNNN` dan tidak dapat diedit; nomor aktif disimpan sementara di `localStorage` agar tetap sama saat halaman dimuat ulang
  - Tanggal permintaan terisi otomatis (zona Asia/Jakarta) dan tetap dapat diubah
  - Dropdown nama pegawai berisi data contoh
  - Tombol “Tambah Barang” membuka dialog berisi dropdown kategori (default “Semua kategori”), kotak pencarian barang, dan daftar barang dengan sisa stok serta status Tersedia/Menipis/Habis; barang berstatus Habis tidak dapat dipilih dan barang yang sudah ditambahkan ditandai
  - Setelah barang dipilih, muncul langkah isi jumlah (minimal 1, maksimal sisa stok) sebelum barang masuk ke daftar “Barang Diminta”
  - Kotak daftar barang diminta dengan empty state
  - Tombol aksi di bawah formulir: “Reset” mengosongkan kembali isian, “Batal” membatalkan pengisian dan kembali ke halaman utama, serta “Kirim Permintaan” yang memvalidasi kelengkapan isian (tanggal, nama, minimal satu barang) dan menampilkan pesan berhasil sementara (belum ada penyimpanan data)
- Halaman admin terproteksi login (`/admin/login` dan `/admin`); aksesnya lewat tautan kecil “Login Admin” di footer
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
    permintaan/page.tsx      # halaman permintaan: judul + formulir permintaan
    globals.css              # token warna, animasi, dan gaya dasar
    admin/
      page.tsx               # halaman admin (wajib sesi)
      actions.ts             # Server Action logout
      login/
        page.tsx             # halaman login admin
        login-form.tsx       # form login (client component)
        actions.ts           # Server Action login
  components/
    brand.tsx                # logo laci dan wordmark LACI KESRA
    site-header.tsx          # header sticky ringkas + tombol Buat Permintaan + kepanjangan LACI KESRA
    site-footer.tsx          # info data contoh + tautan Login Admin
    stock-status-badge.tsx   # pill status stok (Tersedia/Menipis/Habis)
    dashboard/
      search-form.tsx        # client component pencarian (fallback GET)
      filter-bar.tsx         # tab status (Link) + wrapper kategori
      category-select.tsx    # dropdown kategori (client)
      stock-summary.tsx      # ringkasan status stok
      inventory-list.tsx     # daftar barang ringkas
      empty-state.tsx
      dashboard-content.tsx  # server component: filter, hasil, reset, keterangan
      loading-skeletons.tsx  # fallback Suspense
    permintaan/
      permintaan-form.tsx    # client component: formulir permintaan
      item-picker.tsx        # client component: dialog tambah barang (kategori, cari, jumlah)
  data/
    inventory.ts             # 24 barang aktif + 2 arsip nonaktif (contoh)
    employees.ts             # data contoh nama pegawai
  lib/
    inventory.ts             # tipe, aturan status, filter, URL
    inventory-repository.ts  # satu-satunya pintu akses data barang
    employee-repository.ts   # satu-satunya pintu akses data pegawai
    permintaan.ts            # tipe, nomor permintaan, tanggal, snapshot browser
    format.ts                # format angka dan tanggal Indonesia
    admin-auth.ts            # verifikasi kredensial + sesi admin
    scrypt-hash.mjs          # hashing scrypt (dipakai aplikasi dan script)
    login-rate-limit.ts      # pembatasan percobaan login best-effort
    utils.ts
scripts/
  hash-admin-account.mjs     # generator hash kredensial admin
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

Pada tahap ini belum ada dependensi database. Environment variable hanya diperlukan untuk autentikasi admin. Halaman utama memakai Partial Prerender: kerangka halaman bersifat statis, sedangkan pencarian dan daftar barang dialirkan sesuai `searchParams`.

## Catatan keamanan

- Halaman publik hanya-baca dan tidak memiliki API mutasi. Halaman admin dilindungi sesi login.
- Jangan menampilkan harga, vendor, lokasi penyimpanan detail, atau data pemohon di halaman publik.
- Jika data asli nanti dianggap sensitif, tambahkan autentikasi atau pembatasan akses sebelum mengganti data contoh.
- Setiap Server Action atau Route Handler admin baru wajib memeriksa sesi sendiri di server; pengecekan di halaman saja tidak cukup untuk melindungi mutasi data.
