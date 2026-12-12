"use client";

import type { ReactNode } from "react";
import type { Config } from "@/lib/types";
import { calendarUrl, dparts, isHttps } from "@/lib/format";
import { Calendar, Countdown, CopyBtn, CoverArt, Crown, Lines, Rv, RsvpForm, Sil, Stars } from "./ui";

export type Section = { key: string; cls: string; node: ReactNode };
export type Ctx = { guest?: string; preview: boolean; open: () => void };

export function buildSections(c: Config, x: Ctx): Section[] {
  const D = dparts(c.event.date);
  const map = isHttps(c.event.mapUrl) ? c.event.mapUrl : "";
  const pair = `${c.bride.nick} & ${c.groom.nick}`;

  const cover: Section = {
    key: "cover",
    cls: "cover",
    node: (
      <>
        <CoverArt photo={c.photo} label={`${c.bride.nick} dan ${c.groom.nick} berdiri di taman istana`} />
        <div className="cv-in">
          <div className="cv-top">
            <p className="eyebrow">The Wedding of</p>
            <h1 className="names" aria-label={pair}>
              {c.bride.nick} <span className="amp">&amp;</span> {c.groom.nick}
            </h1>
            <p className="gst">
              <span>Kepada Yth.</span>
              <b>{x.guest || (x.preview ? "Nama Tamu" : "Bapak / Ibu / Saudara / i")}</b>
            </p>
          </div>
          <div className="cv-bot">
            <button type="button" className="btn light" onClick={x.open}>
              Buka Undangan
            </button>
          </div>
        </div>
      </>
    ),
  };

  const pembuka: Section = {
    key: "pembuka",
    cls: "s-ivory",
    node: (
      <>
        <div className="arch-fr" aria-hidden />
        <div className="arch-fr in2" aria-hidden />
        <div className="si">
          <Rv>
            <Crown />
          </Rv>
          <Rv i={1}>
            <p className="tx it" style={{ maxWidth: 232 }}>
              {c.text.greet}
            </p>
          </Rv>
          <div className="gl" />
          <Rv i={2}>
            <p className="tx" style={{ maxWidth: 236 }}>
              <Lines text={c.text.open} />
            </p>
          </Rv>
          <div className="gl" />
          <Rv i={3}>
            <p className="tx it" style={{ maxWidth: 228, fontSize: 15 }}>
              <Lines text={c.text.closing} />
            </p>
          </Rv>
        </div>
      </>
    ),
  };

  const ayat: Section = {
    key: "ayat",
    cls: "s-navy",
    node: (
      <div className="si">
        <Rv>
          <p className="eyebrow">Ayat Suci</p>
        </Rv>
        <Rv i={1}>
          <p className="ar" dir="rtl" lang="ar">
            {c.text.arabic}
          </p>
        </Rv>
        <div className="gl" />
        <Rv i={2}>
          <p className="tx it">{c.text.verse}</p>
        </Rv>
        <Rv i={3}>
          <p className="src">{c.text.verseSrc}</p>
        </Rv>
      </div>
    ),
  };

  const person = (p: Config["bride"], i: number) => (
    <Rv i={i} className="pc">
      <div className="med">
        {p.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.photo} alt={p.name} />
        ) : (
          <span className="ini">{(p.nick || p.name).slice(0, 1)}</span>
        )}
      </div>
      <div className="nm">{p.name}</div>
      <p className="pr">
        <Lines text={p.parents} />
      </p>
    </Rv>
  );

  const mempelai: Section = {
    key: "mempelai",
    cls: "s-mist",
    node: (
      <div className="si">
        <Rv>
          <p className="eyebrow">Mempelai</p>
        </Rv>
        <Rv i={1}>
          <h2>Yang Berbahagia</h2>
        </Rv>
        <div className="pair">
          {person(c.bride, 1)}
          <Rv i={2}>
            <div className="amp2">&amp;</div>
          </Rv>
          {person(c.groom, 3)}
        </div>
      </div>
    ),
  };

  const hitung: Section = {
    key: "hitung",
    cls: "s-night",
    node: (
      <>
        <Stars n={18} seed={5} maxY={300} />
        <div className="si top2">
          <Rv>
            <p className="eyebrow">Hitung Mundur</p>
          </Rv>
          <Rv i={1}>
            <h2>Menuju Hari Bahagia</h2>
          </Rv>
          <Rv i={2}>
            <Countdown date={c.event.date} />
          </Rv>
          <Rv i={3}>
            <p className="dline">{D.long}</p>
          </Rv>
        </div>
        <Sil />
      </>
    ),
  };

  const acara: Section = {
    key: "acara",
    cls: "s-ivory tight",
    node: (
      <div className="si cols">
        <Rv>
          <p className="eyebrow">Save the Date</p>
        </Rv>
        <Rv i={1}>
          <h2>Hari Bahagia Kami</h2>
        </Rv>
        <Rv i={2} className="full">
          <Calendar date={c.event.date} />
        </Rv>
        <Rv i={3} className="cards">
          <div className="card">
            <p className="k">Akad Nikah</p>
            <p className="t">{c.event.akadTime.split(/[–-]/)[0].trim()}</p>
            <p className="u">{c.event.akadTime.includes("–") || c.event.akadTime.includes("-") ? "sampai " + c.event.akadTime.split(/[–-]/).slice(1).join("-").trim() : ""}</p>
          </div>
          <div className="card">
            <p className="k">Resepsi</p>
            <p className="t">{c.event.resTime.split(/[–-]/)[0].trim()}</p>
            <p className="u">{c.event.resTime.includes("–") || c.event.resTime.includes("-") ? "sampai " + c.event.resTime.split(/[–-]/).slice(1).join("-").trim() : ""}</p>
          </div>
        </Rv>
        <Rv i={4} className="venue">
          <b>{c.event.venue}</b>
          <p>
            <Lines text={c.event.address} />
          </p>
          <div className="actions">
            {map && (
              <a className="btn ghost sm" href={map} target="_blank" rel="noopener noreferrer">
                Lihat Lokasi
              </a>
            )}
            <a className="btn ghost sm" href={calendarUrl(c)} target="_blank" rel="noopener noreferrer">
              Simpan ke Kalender
            </a>
          </div>
        </Rv>
      </div>
    ),
  };

  const cerita: Section = {
    key: "cerita",
    cls: "s-mist",
    node: (
      <div className="si">
        <Rv>
          <p className="eyebrow">Perjalanan</p>
        </Rv>
        <Rv i={1}>
          <h2>Cerita Kami</h2>
        </Rv>
        <Rv i={2} className="full wide">
          <ul className="tl">
            {c.story.map((s, k) => (
              <li key={k}>
                <p className="y">{s.year}</p>
                <p className="h">{s.title}</p>
                <p className="d">{s.tx}</p>
              </li>
            ))}
          </ul>
        </Rv>
      </div>
    ),
  };

  const rsvp: Section = {
    key: "rsvp",
    cls: "s-ivory tight",
    node: (
      <div className="si">
        <Rv>
          <p className="eyebrow">Konfirmasi</p>
        </Rv>
        <Rv i={1}>
          <h2>Kehadiran Anda</h2>
        </Rv>
        <Rv i={2} className="full">
          <RsvpForm c={c} preview={x.preview} guest={x.guest} />
        </Rv>
      </div>
    ),
  };

  const hadiah: Section = {
    key: "hadiah",
    cls: "s-ivory tight",
    node: (
      <div className="si">
        <Rv>
          <p className="eyebrow">Hadiah</p>
        </Rv>
        <Rv i={1}>
          <h2>Titipan Hati</h2>
        </Rv>
        <Rv i={2}>
          <p className="tx note">
            <Lines text={c.gift.note} />
          </p>
        </Rv>
        <Rv i={3} className="full">
          <div className="gift">
            <p className="bk">{c.gift.bank}</p>
            <p className="no">{c.gift.no}</p>
            <p className="an">a.n. {c.gift.owner}</p>
            <CopyBtn text={c.gift.no} label="Salin Nomor" className="btn ghost sm" />
          </div>
        </Rv>
      </div>
    ),
  };

  const terima: Section = {
    key: "terima",
    cls: "s-dusk thx",
    node: (
      <>
        <Stars n={16} seed={9} maxY={260} />
        <div className="si">
          <Rv>
            <Crown />
          </Rv>
          <Rv i={1}>
            <p className="eyebrow">Dengan Penuh Syukur</p>
          </Rv>
          <Rv i={2}>
            <h2>Terima Kasih</h2>
          </Rv>
          <div className="gl" />
          <Rv i={3}>
            <p className="tx" style={{ maxWidth: 244 }}>
              <Lines text={c.text.thanks} />
            </p>
          </Rv>
          <Rv i={4}>
            <p className="wsl">Wassalamu’alaikum Warahmatullahi Wabarakatuh</p>
          </Rv>
          <Rv i={5}>
            <div className="names">
              {c.bride.nick} <span className="amp">&amp;</span> {c.groom.nick}
            </div>
            <p className="fam">Kami yang berbahagia</p>
          </Rv>
        </div>
        <Sil />
      </>
    ),
  };

  return [cover, pembuka, ayat, mempelai, hitung, acara, cerita, rsvp, hadiah, terima];
}
