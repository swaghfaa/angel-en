/** Satu lagu di folder public, mis. { url: "/lagu-1.mp3", title: "Judul" }. */
export type Song = { url: string; title: string };
export type Story = { year: string; title: string; tx: string };
/** photo: path di folder public (mis. /foto-elsa.jpg). Kosongkan untuk memakai huruf inisial. */
export type Person = { name: string; nick: string; parents: string; photo: string };

export type Config = {
  meta: { title: string; description: string };
  /** Gambar pasangan untuk sampul, berdiri penuh dengan latar transparan (PNG atau WebP), path di folder public */
  photo: string;
  bride: Person;
  groom: Person;
  event: {
    /** Format YYYY-MM-DDTHH:mm, waktu WIB */
    date: string;
    akadTime: string;
    resTime: string;
    venue: string;
    address: string;
    mapUrl: string;
  };
  text: {
    greet: string;
    open: string;
    arabic: string;
    verse: string;
    verseSrc: string;
    closing: string;
    thanks: string;
  };
  story: Story[];
  gift: { note: string; bank: string; no: string; owner: string };
  rsvp: { wa: string };
  /** songs kosong berarti piano buatan browser; bila ada lebih dari satu, diputar berurutan dan berulang. */
  settings: { music: boolean; songs: Song[] };
  shareMsg: string;
};
