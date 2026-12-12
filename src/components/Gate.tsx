/** Halaman pesan sederhana (Not Found, gagal memuat) dengan gaya undangan. Tanpa JavaScript. */
export default function Gate({ title, text, code }: { title: string; text: string; code?: string }) {
  return (
    <main className="gate">
      <div className="gate-in">
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
          <path d="M24 42 8 26C3 20 6 11 14 10c4-.5 7 1.5 10 5 3-3.5 6-5.5 10-5 8 1 11 10 6 16Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        {code && <p className="gate-code">{code}</p>}
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </main>
  );
}
