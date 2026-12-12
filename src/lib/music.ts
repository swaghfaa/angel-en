/**
 * Musik latar. Bila daftar lagu diisi (mis. /lagu-1.mp3 di folder public), lagu diputar berurutan dan berulang.
 * Bila kosong, piano lembut dibuat langsung di browser (tanpa file).
 * Musik juga menjadi jam bagi auto scroll: now() memberi waktu lagu, beat panjang satu ketukan.
 */
const BT = 1.05;
const CH = [
  { b: 38, p: [50, 57, 60, 64], a: [62, 65, 69, 72, 76] },
  { b: 46, p: [53, 57, 62, 65], a: [58, 62, 65, 69, 74] },
  { b: 43, p: [50, 55, 58, 62], a: [55, 58, 62, 65, 69] },
  { b: 45, p: [52, 57, 62, 67], a: [57, 62, 64, 67, 69] },
];
const MA: number[][][] = [
  [[0, 81, 2.5], [3, 77, 1]],
  [[0, 74, 2], [2, 77, 2]],
  [[0, 79, 2], [2, 77, 1], [3, 74, 1]],
  [[0, 76, 4]],
];
const MB: number[][][] = [
  [[0, 84, 2], [2, 81, 2]],
  [[0, 82, 2], [2, 81, 1], [3, 77, 1]],
  [[0, 79, 3], [3, 77, 1]],
  [[0, 74, 4]],
];
const fq = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class Music {
  private ac?: AudioContext;
  private mg?: GainNode;
  private out?: GainNode;
  private tmr?: ReturnType<typeof setInterval>;
  private nT = 0;
  private bar = 0;
  private running = false;
  private audio?: HTMLAudioElement;
  /** Waktu AudioContext saat bar pertama piano dimulai. Semua bar berikutnya jatuh pada kelipatan satu bar. */
  private t0: number | null = null;
  private idx = 0;

  constructor(
    private urls: string[],
    private bpm = 60,
  ) {}

  /** Lama satu ketukan dalam detik. */
  get beat(): number {
    return this.urls.length ? 60 / Math.min(220, Math.max(30, this.bpm || 60)) : BT;
  }

  /** Waktu lagu dalam detik, atau null bila musik tidak sedang berbunyi. */
  now(): number | null {
    if (this.audio) return this.audio.paused ? null : this.audio.currentTime;
    if (this.ac && this.running && this.ac.state === "running" && this.t0 !== null) return Math.max(0, this.ac.currentTime - this.t0);
    return null;
  }

  private tone(n: number, t: number, d: number, v: number, ty: OscillatorType) {
    const ac = this.ac!;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = ty;
    o.frequency.value = fq(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.mg!);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  private key(n: number, t: number, v: number) {
    this.tone(n, t, 3.2, v, "sine");
    this.tone(n + 12, t, 1.6, v * 0.28, "sine");
    this.tone(n + 19, t, 0.8, v * 0.1, "sine");
  }
  private pad(n: number, t: number, d: number, v: number) {
    const ac = this.ac!;
    [-7, 7].forEach((c) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const fl = ac.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.value = fq(n);
      o.detune.value = c;
      fl.type = "lowpass";
      fl.frequency.value = 700;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 1.4);
      g.gain.linearRampToValueAtTime(v, t + d - 0.4);
      g.gain.linearRampToValueAtTime(0, t + d + 1.4);
      o.connect(fl);
      fl.connect(g);
      g.connect(this.mg!);
      o.start(t);
      o.stop(t + d + 1.5);
    });
  }
  private playBar(i: number, alt: boolean, t: number) {
    const c = CH[i];
    const B = BT * 4;
    const pt = [0, 2, 1, 3, 2, 4, 3, 1];
    this.tone(c.b, t, B * 1.1, 0.1, "triangle");
    c.p.forEach((n) => this.pad(n, t, B, 0.012));
    for (let k = 0; k < 8; k++) this.key(c.a[pt[k]], t + (k * BT) / 2, k % 4 === 0 ? 0.055 : 0.038);
    (alt ? MB : MA)[i].forEach((m) => this.key(m[1], t + m[0] * BT, 0.075));
  }
  private pump = () => {
    const ac = this.ac!;
    while (this.nT < ac.currentTime + 1.2) {
      this.playBar(this.bar % 4, Math.floor(this.bar / 4) % 2 === 1, this.nT);
      this.nT += BT * 4;
      this.bar++;
    }
  };

  /** Memulai musik. Resolve true bila benar-benar berbunyi, false bila browser menolak (belum ada sentuhan). */
  async start(): Promise<boolean> {
    try {
      if (this.urls.length) {
        if (!this.audio) {
          const a = new Audio(this.urls[0]);
          a.volume = 0.7;
          a.loop = this.urls.length === 1;
          a.addEventListener("ended", () => {
            this.idx = (this.idx + 1) % this.urls.length;
            a.src = this.urls[this.idx];
            void a.play().catch(() => undefined);
          });
          this.audio = a;
        }
        await this.audio.play();
        return true;
      }
      if (this.running && this.ac?.state === "running") return true;
      if (!this.ac) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new AC();
        this.ac = ac;
        this.mg = ac.createGain();
        this.out = ac.createGain();
        this.out.gain.value = 0.9;
        const cv = ac.createConvolver();
        const wg = ac.createGain();
        const L = Math.floor(ac.sampleRate * 3.4);
        const ir = ac.createBuffer(2, L, ac.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = ir.getChannelData(c);
          for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6);
        }
        cv.buffer = ir;
        wg.gain.value = 0.55;
        this.mg.connect(this.out);
        this.mg.connect(cv);
        cv.connect(wg);
        wg.connect(this.out);
        this.out.connect(ac.destination);
      }
      const ac = this.ac;
      const resumed = ac.resume();
      if (ac.state !== "running") await Promise.race([resumed.catch(() => undefined), new Promise((r) => setTimeout(r, 350))]);
      if (ac.state !== "running") return false; // belum ada sentuhan: coba lagi nanti
      this.out!.gain.cancelScheduledValues(ac.currentTime);
      this.out!.gain.setTargetAtTime(0.9, ac.currentTime, 0.3);
      // bar baru selalu mulai pada kelipatan satu bar dari t0, supaya ketukan tetap searah dengan auto scroll
      const earliest = ac.currentTime + 0.15;
      const B = BT * 4;
      if (this.t0 === null) {
        this.t0 = earliest;
        this.nT = earliest;
      } else {
        this.nT = Math.max(this.nT, this.t0 + Math.ceil((earliest - this.t0) / B - 1e-6) * B);
      }
      this.running = true;
      this.pump();
      clearInterval(this.tmr);
      this.tmr = setInterval(this.pump, 400);
      return true;
    } catch {
      return false; /* browser menolak audio */
    }
  }

  stop() {
    try {
      if (this.audio) this.audio.pause();
      if (this.ac) {
        this.running = false;
        clearInterval(this.tmr);
        this.out!.gain.setTargetAtTime(0, this.ac.currentTime, 0.4);
        const ac = this.ac;
        setTimeout(() => {
          if (!this.running) void ac.suspend();
        }, 1800);
      }
    } catch {
      /* abaikan */
    }
  }
}
