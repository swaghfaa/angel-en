"use client";

import type { ReactNode } from "react";
import type { Config } from "@/lib/types";
import { calendarUrl, dparts, isHttps } from "@/lib/format";
import { Calendar, Countdown, CopyBtn, CoverArt, Crown, Lines, Rv, RsvpForm, Sil, Stars } from "./ui";

export type Section = { key: string; cls: string; node: ReactNode };
export type Ctx = { guest?: string; code?: string; preview: boolean; open: () => void };

/** "10:00 AM – 12:00 PM WIB" menjadi ["10:00 AM", "until 12:00 PM WIB"]. */
function span(t: string): [string, string] {
  const parts = String(t || "").split(/[–-]/);
  const from = parts[0].trim();
  const to = parts.slice(1).join("-").trim();
  return [from, to ? "until " + to : ""];
}

export function buildSections(c: Config, x: Ctx): Section[] {
  const D = dparts(c.event.date);
  const map = isHttps(c.event.mapUrl) ? c.event.mapUrl : "";
  const pair = `${c.bride.nick} & ${c.groom.nick}`;

  const cover: Section = {
    key: "cover",
    cls: "cover",
    node: (
      <>
        <CoverArt photo={c.photo} label={`${c.bride.nick} and ${c.groom.nick} standing in the palace garden`} />
        <div className="cv-in">
          <div className="cv-top">
            <p className="eyebrow">The Wedding of</p>
            <h1 className="names" aria-label={pair}>
              {c.bride.nick} <span className="amp">&amp;</span> {c.groom.nick}
            </h1>
            <p className="gst">
              <span>Dear</span>
              <b>{x.guest || (x.preview ? "Guest Name" : "Honored Guest")}</b>
            </p>
          </div>
          <div className="cv-bot">
            <button type="button" className="btn light" onClick={x.open}>
              Open Invitation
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
              <Lines text={c.text.greet} />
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
          <p className="eyebrow">The Holy Qur’an</p>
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
          <p className="eyebrow">The Bride &amp; Groom</p>
        </Rv>
        <Rv i={1}>
          <h2>The Happy Couple</h2>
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
            <p className="eyebrow">The Countdown</p>
          </Rv>
          <Rv i={1}>
            <h2>Until Our Wedding Day</h2>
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
          <h2>Our Special Day</h2>
        </Rv>
        <Rv i={2} className="full">
          <Calendar date={c.event.date} />
        </Rv>
        <Rv i={3} className="cards">
          <div className="card">
            <p className="k">Ceremony</p>
            <p className="t">{span(c.event.akadTime)[0]}</p>
            <p className="u">{span(c.event.akadTime)[1]}</p>
          </div>
          <div className="card">
            <p className="k">Reception</p>
            <p className="t">{span(c.event.resTime)[0]}</p>
            <p className="u">{span(c.event.resTime)[1]}</p>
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
                View Location
              </a>
            )}
            <a className="btn ghost sm" href={calendarUrl(c)} target="_blank" rel="noopener noreferrer">
              Add to Calendar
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
          <p className="eyebrow">The Journey</p>
        </Rv>
        <Rv i={1}>
          <h2>Our Story</h2>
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
          <p className="eyebrow">RSVP</p>
        </Rv>
        <Rv i={1}>
          <h2>Will You Join Us?</h2>
        </Rv>
        <Rv i={2} className="full">
          <RsvpForm c={c} preview={x.preview} code={x.code} />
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
          <p className="eyebrow">A Gift</p>
        </Rv>
        <Rv i={1}>
          <h2>A Token of Love</h2>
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
            <p className="an">Account name: {c.gift.owner}</p>
            <CopyBtn text={c.gift.no} label="Copy Number" className="btn ghost sm" />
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
            <p className="eyebrow">With Heartfelt Gratitude</p>
          </Rv>
          <Rv i={2}>
            <h2>Thank You</h2>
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
            <p className="fam">With love and gratitude</p>
          </Rv>
        </div>
        <Sil />
      </>
    ),
  };

  return [cover, pembuka, ayat, mempelai, hitung, acara, cerita, rsvp, hadiah, terima];
}
