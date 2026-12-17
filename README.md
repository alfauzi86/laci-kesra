# LACI KESRA

**Layanan Administrasi dan Catatan Inventaris Kesra** — aplikasi ketersediaan barang habis pakai dan pengajuan permintaan untuk Bagian Kesejahteraan Rakyat Kabupaten Kediri.

Halaman publik dapat diakses tanpa login: pegawai mengecek sisa stok, mengirim permintaan barang, lalu melacak status permintaan dengan nomor yang dibuat otomatis. Pengelolaan data (permintaan, barang, stok, kategori, pegawai, laporan) dilakukan di halaman admin yang dilindungi login satu akun.

Data disimpan di database melalui **Prisma**. Untuk pengembangan lokal digunakan **SQLite** (`prisma/dev.db`); skema dibuat portabel agar mudah dipindahkan ke PostgreSQL untuk produksi.

Kredensial admin tidak disimpan dalam bentuk teks biasa; username dan password disimpan sebagai hash `scrypt` di environment variable.

## Menjalankan proyek

```bash
npm install
npm run db:migrate   # membuat/menyinkronkan database lokal
npm run db:seed      # mengisi data contoh awal (opsional)
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Salin `.env.example` menjadi `.env` (jika belum ada) dan pastikan berisi `DATABASE_URL="file:./dev.db"`.

Script yang tersedia:

```bash
npm run lint        # ESLint
npm run build       # build produksi
npm run start       # menjalankan hasil build
npm run admin:hash  # membuat hash kredensial admin
npm run db:generate # generate Prisma Client
npm run db:migrate  # buat/jalankan migrasi (development)
npm run db:deploy   # jalankan migrasi yang sudah ada (produksi)
npm run db:seed     # isi ulang data contoh (menghapus data yang ada)
npm run db:reset    # reset database + seed ulang (development)
```

## Database

- Skema: `prisma/schema.prisma` — model `Category`, `Employee`, `Item`, `Permintaan`, `PermintaanItem`, `StockMovement`, `RequestCounter`.
- Migrasi: `prisma/migrations/`.
- Seed: `prisma/seed.ts` (6 kategori, 26 barang, 8 pegawai). **Perhatian:** seed menghapus seluruh isi tabel sebelum mengisi ulang.
- File database lokal `prisma/dev.db` tidak diikutsertakan ke Git.
- Status permintaan disimpan sebagai string (`MENUNGGU`, `DISETUJUI`, `DITOLAK`, `SELESAI`) agar portabel antara SQLite dan PostgreSQL.
- Stok barang hanya berubah melalui transaksi yang juga mencatat `StockMovement`: stok awal/masuk (`MASUK`), keluar (`KELUAR`), penyesuaian (`PENYESUAIAN`), dan persetujuan permintaan (`PERMINTAAN`).
- Nomor permintaan dibuat di server dalam transaksi dengan pola `PRM-YYYY-MM-NNNN` (periode bulan Asia/Jakarta) dan tidak dapat diubah pengguna.

## Login admin

1. Salin `.env.example` menjadi `.env.local`.
2. Jalankan `npm run admin:hash`, lalu masukkan username dan password admin. Password tidak ditampilkan saat diketik.
3. Salin tiga nilai yang dihasilkan ke `.env.local`:
   - `ADMIN_USERNAME_HASH` — hash username yang sudah dinormalisasi (trim dan huruf kecil)
   - `ADMIN_PASSWORD_HASH` — hash password
   - `ADMIN_SESSION_SECRET` — kunci acak 32 byte untuk menandatangani cookie sesi
4. Jalankan ulang server pengembangan.

Halaman yang tersedia:

- `/` — dashboard publik ketersediaan barang (pencarian, filter kategori, status stok)
- `/permintaan` — formulir pengajuan permintaan barang
- `/lacak` — pelacakan status permintaan berdasarkan nomor (tanpa identitas pegawai)
- `/admin/login` — form login admin
- `/admin` — ringkasan permintaan dan stok yang perlu perhatian
- `/admin/permintaan` — daftar dan pengelolaan permintaan (setujui, tolak, selesaikan)
- `/admin/permintaan/[id]` — detail permintaan
- `/admin/barang` — daftar barang, tambah/ubah barang, atur stok
- `/admin/barang/[id]` — detail barang dan riwayat stok
- `/admin/pegawai` — kelola pegawai (aktif/nonaktif)
- `/admin/kategori` — kelola kategori barang
- `/admin/laporan` — laporan permintaan dengan filter dan ekspor CSV

Catatan keamanan admin:

- Password tidak dienkripsi dua arah, melainkan di-hash satu arah dengan `scrypt` dan salt acak. Verifikasi dilakukan dengan pencocokan hash secara timing-safe.
- Jangan menulis username, password, atau nilai hash asli ke repository. `.env.local` sudah diabaikan Git.
- Jika environment variable belum diatur atau tidak valid, login gagal tertutup dan tidak memakai kredensial default.
- Sesi disimpan di cookie `HttpOnly` bertanda tangan HMAC, berlaku 8 jam, dengan `SameSite=Lax` dan `Secure` di produksi. Logout menghapus cookie tersebut.
- Percobaan login yang gagal dibatasi secara best-effort di memori (8 percobaan per 15 menit per IP). Pembatasan ini tidak dibagi antar-instance serverless.
- Untuk produksi, atur ketiga environment variable tersebut di platform hosting, lalu jalankan ulang `npm run admin:hash` jika kredensial atau kunci sesi ingin diganti.

## Fitur

### Dashboard publik (`/`)

- Pencarian berdasarkan nama, kode, deskripsi, atau kategori barang
- Tab status: Semua, Tersedia, Menipis, Habis
- Dropdown filter kategori yang diambil dari database
- Tab status dan filter kategori menempel di atas layar saat daftar digulir
- Filter tersimpan di URL (`?q=&kategori=&status=`), misalnya `/?q=pulpen&status=menipis`
- Ringkasan jumlah barang Tersedia, Menipis, dan Habis
- Daftar ringkas dengan nama barang, kode dan kategori, sisa stok, serta status berbentuk pill
- Jumlah hasil, tombol Reset saat filter aktif, empty state dengan tombol hapus filter

### Permintaan barang (`/permintaan`)

- Data pegawai aktif, barang aktif, dan kategori dimuat dari database
- Tanggal permintaan terisi otomatis (zona Asia/Jakarta) dan tetap dapat diubah
- Nomor permintaan dibuat otomatis oleh server saat permintaan berhasil dikirim (sebelum dikirim kolom nomor hanya berisi keterangan)
- Dialog “Tambah Barang”: dropdown kategori, pencarian, daftar barang dengan sisa stok dan status; barang berstatus Habis tidak dapat dipilih dan barang yang sudah ditambahkan ditandai
- Setelah barang dipilih, muncul langkah isi jumlah (minimal 1, maksimal sisa stok)
- Validasi dilakukan di server (tanggal, pegawai aktif, ketersediaan barang, jumlah, stok); pesan kesalahan ditampilkan di field terkait
- Setelah berhasil, nomor final ditampilkan beserta tautan untuk melacak permintaan; formulir direset
- Tombol “Reset” mengosongkan isian, “Batal” kembali ke halaman utama, “Kirim Permintaan” mengirim data

### Pelacakan (`/lacak`)

- Cari permintaan berdasarkan nomor `PRM-YYYY-MM-NNNN`
- Menampilkan status, tanggal, barang yang diminta, dan alasan penolakan bila ada
- Tidak menampilkan identitas pemohon atau data pegawai

### Admin

- **Ringkasan** (`/admin`): kartu jumlah permintaan per status, daftar permintaan terbaru, dan daftar stok menipis/habis
- **Permintaan**: tab status, pencarian nomor/nama pegawai, filter rentang tanggal, pagination; detail menampilkan stok terkini, peringatan bila stok kurang, serta aksi Setujui (stok otomatis berkurang + catatan stok), Tolak (alasan wajib), dan Selesaikan
- **Barang**: filter/pencarian/pagination, tambah dan ubah barang (kode unik, kategori, satuan, stok minimum, deskripsi, status aktif), dialog Atur Stok (`MASUK`, `KELUAR`, `PENYESUAIAN`), serta detail dengan riwayat pergerakan stok
- **Pegawai**: tambah, ubah nama, aktifkan/nonaktifkan (nama duplikat ditolak)
- **Kategori**: tambah, ubah nama/slug/urutan, hapus (ditolak bila masih dipakai barang)
- **Laporan**: filter rentang tanggal, status, pegawai; ringkasan jumlah; tautan ekspor CSV; route ekspor CSV juga dilindungi sesi admin
- Konfirmasi aksi memakai dialog native `<dialog>`; perubahan data memakai Server Action yang memeriksa sesi admin

### Aksesibilitas & tampilan

- Token warna konsisten (`canvas`, `surface`, `ink`, `muted`, `line`, `primary`, `ok`, `warn`, `danger`, dan varian `-dot`/`-soft`)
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
prisma/
  schema.prisma              # model database (kategori, pegawai, barang, permintaan, stok)
  seed.ts                    # data contoh awal
  migrations/                # migrasi Prisma
src/
  app/
    layout.tsx               # font, metadata, viewport
    page.tsx                 # dashboard publik: ringkasan, pencarian, filter, daftar
    permintaan/
      page.tsx               # halaman permintaan
      actions.ts             # Server Action simpan permintaan
    lacak/page.tsx           # pelacakan permintaan publik
    globals.css              # token warna, animasi, dan gaya dasar
    admin/
      actions.ts             # Server Action logout
      login/
        page.tsx             # halaman login admin
        login-form.tsx       # form login (client component)
        actions.ts           # Server Action login
      (dashboard)/
        layout.tsx           # shell admin (wajib sesi) + navigasi
        page.tsx             # ringkasan admin
        permintaan/          # daftar, detail, dan aksi permintaan
        barang/              # daftar, detail riwayat stok, dan aksi barang
        pegawai/             # kelola pegawai
        kategori/            # kelola kategori
        laporan/             # laporan + route ekspor CSV
  components/
    brand.tsx                # logo laci dan wordmark LACI KESRA
    site-header.tsx          # header sticky ringkas + tombol Buat Permintaan
    site-footer.tsx          # info LACI KESRA + tautan Lacak Permintaan & Login Admin
    stock-status-badge.tsx   # pill status stok (Tersedia/Menipis/Habis)
    dashboard/               # pencarian, filter, ringkasan, daftar, skeleton
    permintaan/              # formulir permintaan, item picker, status badge
    admin/                   # navigasi, aksi permintaan, form/dialog barang, pegawai, kategori
  data/
    inventory.ts             # data contoh barang (dipakai seed)
    employees.ts             # data contoh pegawai (dipakai seed)
  lib/
    prisma.ts                # singleton Prisma Client
    errors.ts                # DomainError untuk kesalahan yang aman ditampilkan
    cache-tags.ts            # konstanta cache tag revalidasi
    inventory.ts             # tipe, aturan status, filter, URL
    inventory-repository.ts  # akses barang + penyesuaian stok
    category-repository.ts   # akses kategori
    employee-repository.ts   # akses pegawai
    permintaan-repository.ts # buat, proses, lacak, dan laporan permintaan
    permintaan.ts            # status, nomor permintaan, tanggal, snapshot browser
    format.ts                # format angka dan tanggal Indonesia
    admin-auth.ts            # verifikasi kredensial + sesi admin
    scrypt-hash.mjs          # hashing scrypt (dipakai aplikasi dan script)
    login-rate-limit.ts      # pembatasan percobaan login best-effort
    utils.ts
scripts/
  hash-admin-account.mjs     # generator hash kredensial admin
```

## Catatan keamanan

- Halaman publik hanya-baca dan tidak memiliki API mutasi. Pengiriman permintaan dari `/permintaan` divalidasi ulang di server.
- Halaman publik tidak menampilkan data pemohon; `/lacak` hanya menampilkan nomor, tanggal, status, barang, dan catatan penolakan.
- Setiap Server Action atau Route Handler admin memeriksa sesi sendiri di server (`requireAdminSession()` / `getAdminSession()`); pengecekan di halaman saja tidak cukup untuk melindungi mutasi data.
- Route ekspor CSV (`/admin/laporan/export`) mengembalikan `401` bila tidak ada sesi admin.
- Untuk produksi, pindahkan `DATABASE_URL` ke PostgreSQL (ubah `provider` di `prisma/schema.prisma`), jalankan `npm run db:generate`, buat migrasi baru bila perlu, lalu jalankan `npm run db:deploy` di luar proses build.
