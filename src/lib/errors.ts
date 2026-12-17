/** Kesalahan yang aman ditampilkan ke pengguna (validasi / aturan bisnis). */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}
