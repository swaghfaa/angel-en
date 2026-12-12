export type GH = { owner: string; repo: string; branch: string; token: string };

export function textToB64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let r = "";
  bytes.forEach((b) => (r += String.fromCharCode(b)));
  return btoa(r);
}

/** Menulis (membuat atau menimpa) satu file di repo lewat GitHub API. Setiap penulisan menjadi satu commit. */
export async function putFile(gh: GH, path: string, contentB64: string, message: string): Promise<void> {
  const base = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${path}`;
  const headers = {
    Authorization: `Bearer ${gh.token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  let sha: string | undefined;
  const g = await fetch(`${base}?ref=${encodeURIComponent(gh.branch)}`, { headers });
  if (g.ok) sha = ((await g.json()) as { sha: string }).sha;
  else if (g.status !== 404) throw new Error(`Gagal membaca ${path} (${g.status}). Periksa nama repo, branch, dan token.`);
  const r = await fetch(base, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ message, content: contentB64, branch: gh.branch, sha }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Gagal menulis ${path} (${r.status}). ${t.slice(0, 160)}`);
  }
}
