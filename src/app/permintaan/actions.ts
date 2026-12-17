"use server";

import { DomainError } from "@/lib/errors";
import {
  createPermintaan,
  type CreatePermintaanInput,
} from "@/lib/permintaan-repository";

export type SubmitPermintaanFieldErrors = {
  tanggal?: string;
  nama?: string;
  items?: string;
  form?: string;
};

export type SubmitPermintaanState = {
  ok: boolean;
  nomor?: string;
  error?: string;
  fieldErrors?: SubmitPermintaanFieldErrors;
};

export async function buatPermintaan(
  input: CreatePermintaanInput,
): Promise<SubmitPermintaanState> {
  if (!input || typeof input !== "object") {
    return {
      ok: false,
      error: "Data permintaan tidak valid.",
      fieldErrors: { form: "Data permintaan tidak valid." },
    };
  }

  try {
    const created = await createPermintaan(input);

    return { ok: true, nomor: created.nomor };
  } catch (error) {
    if (error instanceof DomainError) {
      const message = error.message;
      const fieldErrors: SubmitPermintaanFieldErrors = {};

      if (/tanggal/i.test(message)) {
        fieldErrors.tanggal = message;
      } else if (/pegawai|nama/i.test(message)) {
        fieldErrors.nama = message;
      } else if (/barang|jumlah|stok/i.test(message)) {
        fieldErrors.items = message;
      } else {
        fieldErrors.form = message;
      }

      return { ok: false, error: message, fieldErrors };
    }

    console.error("[permintaan] Gagal menyimpan permintaan.", error);

    return {
      ok: false,
      error: "Permintaan gagal dikirim. Coba lagi beberapa saat lagi.",
      fieldErrors: {
        form: "Permintaan gagal dikirim. Coba lagi beberapa saat lagi.",
      },
    };
  }
}
