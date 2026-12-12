"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Config } from "@/lib/types";
import { Music } from "@/lib/music";
import { AutoScroll, type Stop } from "@/lib/autoscroll";
import { buildSections } from "./sections";
import { PreviewCtx, ScrollCtx } from "./ui";

type Props = {
  config: Config;
  guest?: string;
  /** Kode tamu dari link; ikut dikirim bersama konfirmasi kehadiran. */
  code?: string;
  /** Pratinjau di dashboard: digulir di dalam bingkai ponsel, tanpa musik. */
  preview?: boolean;
  /** Pada pratinjau, bagian yang ditampilkan dikendalikan dari luar. */
  index?: number;
};

/** Lama diam di tiap bagian (detik) saat auto scroll. Bagian yang tidak tercantum dilewati; "rsvp" menjadi titik akhir. */
const HOLD: Record<string, number> = { pembuka: 10, ayat: 9, mempelai: 8, hitung: 6, acara: 11, cerita: 8 };

export default function Invitation({ config, guest, code, preview = false, index }: Props) {
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(preview);
  // Sebelum tombol Open Invitation ditekan, hanya sampul yang ada di halaman, jadi tamu tidak bisa menggulir tanpa musik.
  const [opened, setOpened] = useState(preview);
  const music = useRef<Music | null>(null);
  const auto = useRef<AutoScroll | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const col = useRef<HTMLDivElement | null>(null);

  const scrollTo = useCallback(
    (i: number) => {
      const root: ParentNode | null = preview ? scroller.current : document;
      const el = root?.querySelector<HTMLElement>(`[data-sec="${i}"]`);
      if (!el) return;
      if (preview) scroller.current?.scrollTo({ top: el.offsetTop, behavior: "smooth" });
      else el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [preview],
  );

  useEffect(() => {
    if (!preview && "scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!preview) window.scrollTo(0, 0);
  }, [preview]);

  const urls = useMemo(() => (config.settings.songs ?? []).map((x) => x.url).filter(Boolean), [config.settings.songs]);
  const musicOn = config.settings.music;
  const bpm = config.settings.bpm;
  const getMusic = useCallback(() => {
    if (!music.current) music.current = new Music(urls, bpm);
    return music.current;
  }, [urls, bpm]);

  // Animasi pembuka dimulai setelah font siap, supaya huruf tidak berganti bentuk di tengah gerakan.
  useEffect(() => {
    if (preview) return;
    let dead = false;
    const go = () => !dead && requestAnimationFrame(() => !dead && setReady(true));
    const f = document.fonts;
    if (!f?.load) {
      go();
      return;
    }
    const t = setTimeout(go, 1500);
    void Promise.all([f.load('44px "Pinyon Script"'), f.load('10px "Cinzel"'), f.load('italic 16px "Cormorant Garamond"')]).then(
      () => {
        clearTimeout(t);
        go();
      },
      go,
    );
    return () => {
      dead = true;
      clearTimeout(t);
    };
  }, [preview]);

  // Coba memutar lagu begitu halaman terbuka. Browser biasanya menolak sebelum ada sentuhan,
  // jadi sentuhan atau klik pertama di mana pun langsung menyalakan lagunya.
  useEffect(() => {
    if (preview || !musicOn) return;
    let dead = false;
    const evs = ["pointerup", "touchend", "click", "keydown"] as const;
    const off = () => evs.forEach((e) => window.removeEventListener(e, onGesture, true));
    const attempt = async () => {
      const ok = await getMusic().start();
      if (ok && !dead) {
        setPlaying(true);
        off();
      }
      return ok;
    };
    function onGesture() {
      void attempt();
    }
    void attempt().then((ok) => {
      if (!ok && !dead) evs.forEach((e) => window.addEventListener(e, onGesture, true));
    });
    return () => {
      dead = true;
      off();
    };
  }, [preview, musicOn, getMusic]);

  const stops = useCallback((): Stop[] => {
    const out: Stop[] = [];
    const vh = window.innerHeight;
    const secs = Array.from(document.querySelectorAll<HTMLElement>("[data-sec]"));
    for (const el of secs) {
      const key = el.id;
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (key === "rsvp") {
        out.push({ y: top, hold: 0, end: true });
        break;
      }
      const hold = HOLD[key];
      if (!hold) continue;
      out.push({ y: top, hold });
      // bagian yang lebih tinggi dari layar digulir bertahap
      const h = el.offsetHeight;
      if (h > vh * 1.2) {
        const step = vh * 0.75;
        for (let y = step; y < h - vh + step; y += step) out.push({ y: top + Math.min(y, h - vh), hold: hold * 0.7 });
      }
    }
    return out;
  }, []);

  const open = useCallback(() => {
    if (preview) {
      setTimeout(() => scrollTo(1), 80);
      return;
    }
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // start() dipanggil langsung dari sentuhan ini, itulah yang membuat browser mengizinkan suara
    const started = musicOn ? getMusic().start() : Promise.resolve(false);
    setOpened(true);
    // bagian lain baru tampil setelah setOpened, jadi tunggu dua frame sebelum mengukur dan menggulir
    const later = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));
    if (reduce) {
      void started.then((ok) => ok && setPlaying(true));
      later(() => scrollTo(1));
      return;
    }
    auto.current?.stop();
    void started.then((ok) => {
      if (ok) setPlaying(true);
      const m = music.current;
      later(() => {
        const t0 = performance.now();
        const a = new AutoScroll({
          // memakai jam musik bila lagu berbunyi; bila tidak, jam biasa dengan 60 ketukan per menit
          clock: ok && m ? () => m.now() : () => (performance.now() - t0) / 1000,
          beat: ok && m ? () => m.beat : () => 1,
          stops,
          onEnd: () => {
            if (auto.current === a) auto.current = null;
          },
        });
        auto.current = a;
        a.start();
      });
    });
  }, [preview, musicOn, getMusic, scrollTo, stops]);

  const toggleMusic = () => {
    const m = getMusic();
    if (playing) {
      m.stop();
      auto.current?.stop();
      auto.current = null;
    } else void m.start();
    setPlaying(!playing);
  };
  useEffect(
    () => () => {
      auto.current?.stop();
      music.current?.stop();
    },
    [],
  );

  useEffect(() => {
    if (preview && index !== undefined) scrollTo(index);
  }, [preview, index, scrollTo]);

  // Isi dirancang untuk lebar 320px; kolom yang lebih lebar memperbesarnya (maks. 1,5x).
  useEffect(() => {
    const el = col.current;
    if (!el) return;
    const fit = () => {
      const k = Math.min(1.5, Math.max(1, el.clientWidth / 320));
      el.style.setProperty("--k", k.toFixed(3));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sections = useMemo(() => buildSections(config, { guest, code, preview, open }), [config, guest, code, preview, open]);

  const body = (
    <div className={"lp" + (preview ? " pv" : "")} ref={scroller}>
      <div className={"lpc" + (ready ? " ready" : "") + (opened ? "" : " locked")} ref={col}>
        {sections.map((s, k) => (
          <section key={s.key} data-sec={k} id={s.key} className={`sec ${s.cls}`}>
            {s.node}
          </section>
        ))}
      </div>
      {!preview && config.settings.music && (
        <button type="button" className={"mus" + (playing ? " on" : "")} onClick={toggleMusic} aria-label={playing ? "Pause music" : "Play music"}>
          <i />
          <i />
          <i />
          <i />
        </button>
      )}
    </div>
  );

  return (
    <PreviewCtx.Provider value={preview}>
      <ScrollCtx.Provider value={preview ? scroller : null}>{preview ? <div className="device">{body}</div> : body}</ScrollCtx.Provider>
    </PreviewCtx.Provider>
  );
}
