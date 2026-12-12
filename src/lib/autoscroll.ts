/**
 * Auto scroll pelan yang mengikuti irama musik.
 * Halaman bergeser dari satu titik ke titik berikutnya dalam beberapa bar, lalu diam selama beberapa bar agar terbaca.
 * Setiap geseran dimulai tepat pada ketukan pertama sebuah bar (kelipatan 4 ketukan), dan waktunya diambil dari jam musik,
 * jadi bila musik dijeda, gulir ikut berhenti. Sentuhan, roda mouse, atau tombol keyboard dari tamu langsung menghentikannya.
 */
export type Stop = { y: number; hold: number; end?: boolean };

type Opts = {
  /** Waktu musik dalam detik, atau null bila sedang jeda. */
  clock: () => number | null;
  /** Panjang satu ketukan dalam detik. */
  beat: () => number;
  /** Titik berhenti, dihitung ulang tiap kali sebuah geseran dimulai (tinggi halaman bisa berubah). */
  stops: () => Stop[];
  onEnd: () => void;
};

const ease = (p: number) => (1 - Math.cos(Math.PI * p)) / 2;
const EVENTS = ["wheel", "touchstart", "pointerdown", "mousedown", "keydown"] as const;

export class AutoScroll {
  private raf = 0;
  private live = false;
  private i = 0;
  private phase: "sync" | "glide" | "hold" = "sync";
  private target = 0;
  private t0 = 0;
  private y0 = 0;
  private y1 = 0;
  private dur = 0;
  private holdEnd = 0;
  private last = -1;
  private cur: Stop[] = [];

  constructor(private o: Opts) {}

  get running() {
    return this.live;
  }

  start() {
    if (this.live) return;
    this.live = true;
    this.i = 0;
    this.phase = "sync";
    this.last = -1;
    this.target = -1;
    EVENTS.forEach((e) => window.addEventListener(e, this.cancel, { passive: true, capture: true }));
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    if (!this.live) return;
    this.live = false;
    cancelAnimationFrame(this.raf);
    EVENTS.forEach((e) => window.removeEventListener(e, this.cancel, { capture: true }));
  }

  private cancel = () => {
    this.stop();
    this.o.onEnd();
  };

  private finish() {
    this.stop();
    this.o.onEnd();
  }

  private tick = () => {
    if (!this.live) return;
    this.raf = requestAnimationFrame(this.tick);
    const m = this.o.clock();
    if (m === null) return; // musik dijeda: gulir menunggu
    const bar = this.o.beat() * 4;
    if (this.last >= 0 && m < this.last - 0.4) {
      // lagu mengulang atau pindah ke lagu berikutnya: sinkron lagi di ketukan pertama berikutnya
      this.phase = "sync";
      this.target = -1;
    }
    this.last = m;

    if (this.phase === "sync") {
      if (this.target < 0) this.target = Math.ceil((m - 1e-3) / bar) * bar;
      if (m < this.target) return;
      this.begin(this.target, bar);
    }
    if (this.phase === "glide") {
      const p = Math.min(1, Math.max(0, (m - this.t0) / this.dur));
      window.scrollTo(0, this.y0 + (this.y1 - this.y0) * ease(p));
      if (p >= 1) {
        const s = this.cur[this.i];
        if (s?.end) return this.finish();
        const bars = Math.max(1, Math.round((s?.hold ?? 6) / bar));
        this.holdEnd = this.t0 + this.dur + bars * bar;
        this.phase = "hold";
      }
    }
    if (this.phase === "hold" && m >= this.holdEnd) {
      this.i++;
      this.begin(this.holdEnd, bar);
    }
  };

  /** Mulai geseran ke titik berikutnya pada waktu t (sebuah ketukan pertama). */
  private begin(t: number, bar: number) {
    this.cur = this.o.stops();
    const s = this.cur[this.i];
    if (!s) return this.finish();
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    this.y0 = window.scrollY;
    this.y1 = Math.min(max, Math.max(0, s.y));
    // geseran sekitar 7 detik, dibulatkan ke jumlah bar utuh
    const bars = Math.min(4, Math.max(1, Math.round(7 / bar)));
    this.dur = bars * bar;
    this.t0 = t;
    this.phase = "glide";
  }
}
