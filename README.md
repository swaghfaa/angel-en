# Undangan pernikahan Elsa & Angga

Undangan online bergaya istana kerajaan, berbentuk landing page yang digulir ke bawah. Warnanya biru royal, gading, dan emas, dengan sampul kastil dan taman tempat kalian berdiri. Gerak dibuat secukupnya: teks muncul perlahan saat digulir, awan bergeser, dan bintang berkelip. Dibuat dengan Next.js 16 (App Router), tanpa database. Seluruh isi ada di satu file, `src/config/invitation.json`.

## Jalankan di komputer

```bash
npm install
npm run dev
```

Buka http://localhost:3000 untuk undangan dan http://localhost:3000/admin untuk dashboard.

## Ukuran layar

Tampilan menyesuaikan lebar layar:

- **HP:** satu kolom penuh. Sampul selalu muat dalam satu layar, dengan tombol Buka Undangan terlihat tanpa menggulir.
- **Tablet:** satu kolom yang lebih besar, sampul tetap satu layar penuh.
- **Desktop (lebar 900 px ke atas):** sampul menjadi pemandangan lebar kastil dan taman, Mempelai berdampingan, Acara dua kolom (kalender di kiri), dan Cerita Kami mendatar.

Pratinjau di dashboard selalu berbentuk HP, tidak ikut berubah saat jendela dilebarkan.

## Kata sandi dashboard

Dashboard `/admin` dilindungi kata sandi yang dicek di server. Isi variabel `ADMIN_PASSWORD` di Vercel (Settings, Environment Variables), lalu Redeploy. Setelah masuk, browser menyimpan cookie yang tidak bisa dibaca skrip (HttpOnly) selama 7 hari, dan tombol Keluar ada di bagian atas dashboard. Data konfirmasi tamu hanya bisa diambil dengan cookie itu.

- Di situs yang sudah di-deploy, `/admin` terkunci selama `ADMIN_PASSWORD` belum diisi.
- Di komputer sendiri (`npm run dev`) dashboard terbuka tanpa kata sandi, kecuali Anda mengisi `ADMIN_PASSWORD` di file `.env.local`.
- Pakai kata sandi yang panjang. Kata sandi dipakai untuk mengakses dashboard saja. Menerbitkan perubahan ke situs tetap membutuhkan token GitHub milik Anda.

## Konfirmasi tamu (Upstash Redis)

Agar konfirmasi dan ucapan tamu tersimpan dan terlihat di dashboard (tab Konfirmasi), hubungkan penyimpanan gratis:

1. Di Vercel buka proyek, tab Storage, Create Database, pilih Upstash for Redis, paket gratis.
2. Hubungkan ke proyek ini. Vercel menambahkan `KV_REST_API_URL` dan `KV_REST_API_TOKEN` otomatis.
3. Redeploy.

Tab Konfirmasi menampilkan jumlah pengisi, total orang yang hadir, daftar nama dengan ucapannya, pencarian, tombol hapus, dan unduh CSV. Bila penyimpanan belum terhubung, tombol di undangan membuka WhatsApp ke nomor yang diisi, seperti sebelumnya. Pengiriman dibatasi 8 kali per 10 menit per alamat IP untuk mencegah spam.

## Pasang di GitHub dan Vercel

1. Buat repo baru di GitHub, lalu dorong folder ini:
   ```bash
   git init
   git add .
   git commit -m "Undangan pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/undangan-elsa-angga.git
   git push -u origin main
   ```
2. Di vercel.com pilih Add New, Project, lalu impor repo itu. Semua pengaturan bawaan sudah benar, klik Deploy.
3. Setiap push ke `main` membuat Vercel membangun ulang situs otomatis.

## Mengubah isi undangan

Ada tiga cara, semuanya berujung pada perubahan file `src/config/invitation.json`:

- **Dashboard `/admin` dengan token GitHub.** Edit semua bagian dengan pratinjau langsung, lalu buka tab Terbitkan dan klik Terbitkan ke GitHub. Dashboard menyimpan file itu ke repo lewat GitHub API dan Vercel membangun ulang situs, biasanya kurang dari dua menit.
  - Buat token di GitHub: Settings, Developer settings, Fine-grained tokens. Pilih hanya repo undangan ini, izin Repository permissions, Contents: Read and write.
  - Token disimpan di browser Anda saja (localStorage), tidak pernah masuk ke situs.
- **Dashboard tanpa token.** Di tab Terbitkan, unduh `invitation.json` (dan gambar yang diganti), lalu ganti file itu di repo lewat GitHub.
- **Edit file langsung** di editor atau di github.com.

Gambar yang dipakai ada di folder `public`:

- `pasangan.webp`: gambar sampul, pasangan berdiri penuh dengan latar transparan.
- `foto-elsa.jpg` dan `foto-angga.jpg`: foto di bagian Mempelai.
- `og.jpg`: gambar pratinjau saat link dibagikan (1200x630).

Di dashboard, tab Mempelai & foto, ketiga gambar pertama bisa diganti. Gambar sampul harus berlatar transparan (PNG atau WebP) supaya menyatu dengan taman. Jika file gambar baru berbeda format, dashboard menyimpannya dengan ekstensi yang sesuai, misalnya `pasangan.png`.

## Membagikan ke tamu

Di dashboard, tab Tamu & bagikan: tulis nama tamu satu per baris lalu klik Tambah tamu. Daftar tamu disimpan di Upstash, jadi tidak hilang saat halaman dimuat ulang. Setiap tamu mendapat link pribadi dengan kode acak, misalnya `https://situs-anda.vercel.app/?to=k7m2xq9p4d`. Nama tamu tampil di sampul, dan konfirmasinya tercatat atas namanya. Tersedia tombol Salin pesan (kalimat pengantar lengkap dengan nama dan link tamu, tinggal ditempel ke chat), Salin link, WhatsApp, dan Hapus. Kalimat pengantarnya bisa diubah di kolom Pesan pengantar; `{nama}` dan `{link}` diganti otomatis.

**Hanya tamu terdaftar yang bisa membuka undangan.** Alamat situs tanpa kode, atau dengan kode yang tidak terdaftar (termasuk `?to=Nama`), menampilkan halaman Not Found, dan isi undangan tidak dikirim ke browser. Menghapus tamu langsung mematikan linknya. Dashboard juga menunjukkan siapa yang sudah membuka dan siapa yang sudah konfirmasi. Mengirim konfirmasi juga butuh kode tamu yang valid.

Catatan: pratinjau link (WhatsApp, dll.) hanya muncul untuk link berkode, karena alamat tanpa kode mengembalikan 404. Tanpa penyimpanan Upstash, di komputer sendiri (`npm run dev`) undangan tetap terbuka untuk dicoba dan nama diambil dari `?to=Nama`. Di situs yang sudah di-deploy, tanpa penyimpanan undangan tidak ditampilkan.

## Pengaturan lain

- **Lagu.** Di dashboard, tab Hadiah & musik, klik Tambah lagu dan pilih satu atau beberapa file (maksimal 25 MB per lagu). Daftar bisa diurutkan dan diberi judul. Lagu diputar berurutan dan berulang. Saat Terbitkan ke GitHub, lagu ikut diunggah sebagai `public/lagu-1.mp3`, `lagu-2.mp3`, dan seterusnya. Tanpa token, unduh lagunya dari tab Terbitkan, taruh di folder `public`, dan isi `settings.songs` di `invitation.json`. Daftar kosong memakai piano buatan browser. Pakai lagu yang Anda punya haknya.
- **Kapan lagu mulai.** Undangan mencoba memutar lagu begitu halaman terbuka. Browser hampir selalu menolak suara sebelum tamu menyentuh layar, jadi lagu mulai pada sentuhan atau klik pertama di mana pun, atau saat tombol Open Invitation ditekan. Itu aturan browser dan tidak bisa dilewati dari kode. Tombol bundar kecil di pojok kanan bawah menjeda lagu.
- **Halaman terkunci di sampul.** Sebelum tombol Open Invitation ditekan, hanya sampul yang ada di halaman, jadi tamu tidak bisa menggulir tanpa musik. Tombolnya berdenyut pelan sebagai ajakan untuk menekan.
- **Auto scroll.** Setelah Open Invitation ditekan, halaman bergeser pelan dari bagian ke bagian dan berhenti sejenak di tiap bagian agar terbaca. Setiap geseran dimulai tepat pada ketukan pertama sebuah bar, memakai waktu lagu sebagai jam, jadi bila lagu dijeda, gulir ikut berhenti. Sentuhan, roda mouse, atau tombol keyboard dari tamu menghentikannya, dan auto scroll berhenti di bagian RSVP. Untuk lagu sendiri, isi `settings.bpm` (tempo, ketukan per menit) di dashboard supaya geserannya pas dengan ketukan. Piano bawaan sudah pas. Auto scroll tidak berjalan bila perangkat tamu meminta gerak dikurangi.
- **Bahasa.** Seluruh undangan berbahasa Inggris. Dashboard tetap berbahasa Indonesia. Nilai kehadiran di data konfirmasi tetap "Hadir" dan "Berhalangan hadir" agar cocok dengan data lama.
- **Pratinjau link.** `og.jpg` adalah gambar kecil yang muncul saat link dibagikan. WhatsApp menyimpan pratinjau tiap link beberapa hari. Bila gambar belum muncul, tambahkan `?v=2` di ujung link (link tamu berkode sudah dianggap link baru) agar dianggap link baru.
- **Domain sendiri.** Tambahkan di Vercel, Settings, Domains.
- **Link WhatsApp konfirmasi.** Isi nomor di tab Hadiah & RSVP, format `6281234567890`.

## Batasan karena tanpa database

- Tanpa Upstash, konfirmasi kehadiran hanya dikirim sebagai pesan WhatsApp. Dengan Upstash, konfirmasi tersimpan dan terlihat di dashboard.
- Ucapan tamu hanya terlihat di dashboard, belum ditampilkan di undangan.
- Perubahan dari dashboard baru terlihat tamu setelah Vercel selesai membangun ulang.

## Struktur

```
src/config/invitation.json    semua teks, tanggal, gambar, rekening
src/components/sections.tsx   sepuluh bagian undangan
src/components/art.ts         ilustrasi sampul (kastil dan taman) dan siluet
src/components/Invitation.tsx kerangka halaman, musik, auto scroll, dan skala layar
src/lib/autoscroll.ts          auto scroll yang mengikuti ketukan musik
src/components/ui.tsx         kalender, hitung mundur, formulir konfirmasi
src/app/api/                  login admin dan simpan/baca konfirmasi
src/lib/auth.ts, store.ts     cookie login dan penyimpanan Upstash
src/components/Admin.tsx      dashboard
src/app/globals.css           seluruh gaya dan palet warna
public/                       pasangan.webp, foto-elsa.jpg, foto-angga.jpg, og.jpg
```
