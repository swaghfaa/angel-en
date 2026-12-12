import "./globals.css";
import { config } from "@/lib/config";

/** Alamat situs tanpa garis miring di akhir. Dipakai untuk gambar pratinjau link, yang wajib beralamat lengkap. */
function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  if (!raw) return "http://localhost:3000";
  return (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, "");
}
const site = siteUrl();
const OG = `${site}/og.jpg?v=2`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#2b3f87" />
        <title>{config.meta.title}</title>
        <meta name="description" content={config.meta.description} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={config.meta.title} />
        <meta property="og:locale" content="en_US" />
        <meta property="og:url" content={site} />
        <meta property="og:title" content={config.meta.title} />
        <meta property="og:description" content={config.meta.description} />
        <meta property="og:image" content={OG} />
        <meta property="og:image:secure_url" content={OG} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={config.meta.title} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={config.meta.title} />
        <meta name="twitter:description" content={config.meta.description} />
        <meta name="twitter:image" content={OG} />
        <link rel="image_src" href={OG} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400&family=Cinzel:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=Pinyon+Script&display=swap"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
