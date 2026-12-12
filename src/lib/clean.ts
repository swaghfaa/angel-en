/** Membersihkan teks dari pengguna: buang karakter kontrol (baris baru dipertahankan), pangkas, batasi panjang. */
export const clean = (v: unknown, max: number) =>
  (typeof v === "string" ? v : "")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);

/** Kode tamu: 10 karakter acak dari 31 huruf/angka yang tidak membingungkan (tanpa i, l, o, 0, 1). */
export const CODE_RE = /^[a-z0-9]{6,32}$/;
