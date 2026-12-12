"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Config } from "@/lib/types";
import { Music } from "@/lib/music";
import { buildSections } from "./sections";
import { PreviewCtx, ScrollCtx } from "./ui";

type Props = {
  config: Config;
  guest?: string;
  /** Pratinjau di dashboard: digulir di dalam bingkai ponsel, tanpa musik. */
  preview?: boolean;
  /** Pada pratinjau, bagian yang ditampilkan dikendalikan dari luar. */
  index?: number;
};

export default function Invitation({ config, guest, preview = false, index }: Props) {
  const [playing, setPlaying] = useState(false);
  const music = useRef<Music | null>(null);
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

  const open = useCallback(() => {
    if (!preview && config.settings.music) {
      if (!music.current) music.current = new Music(urls);
      music.current.start();
      setPlaying(true);
    }
    setTimeout(() => scrollTo(1), 80);
  }, [config.settings.music, urls, preview, scrollTo]);

  const toggleMusic = () => {
    if (!music.current) music.current = new Music(urls);
    if (playing) music.current.stop();
    else music.current.start();
    setPlaying(!playing);
  };
  useEffect(() => () => music.current?.stop(), []);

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

  const sections = useMemo(() => buildSections(config, { guest, preview, open }), [config, guest, preview, open]);

  const body = (
    <div className={"lp" + (preview ? " pv" : "")} ref={scroller}>
      <div className="lpc" ref={col}>
        {sections.map((s, k) => (
          <section key={s.key} data-sec={k} id={s.key} className={`sec ${s.cls}`}>
            {s.node}
          </section>
        ))}
      </div>
      {!preview && config.settings.music && (
        <button type="button" className={"mus" + (playing ? " on" : "")} onClick={toggleMusic} aria-label={playing ? "Jeda musik" : "Putar musik"}>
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
