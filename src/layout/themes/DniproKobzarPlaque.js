import React, { useState } from "react";
import { useGlobalColorScheme } from "@/layout/theme";

const MASTERPIECES = [
  {
    roman: "I",
    title: "«Причинна»",
    subtitle: "The Bewitched · 1837",
    ukrainian: [
      "Реве та стогне Дніпр широкий,",
      "Сердитий вітер завива,",
      "Додолу верби гне високі,",
      "Горами хвилю підійма.",
    ],
    english:
      "The wide Dnipro roars and groans, the angry wind howls, bending tall willows low and lifting waves like mountains — while the pale moon pitches through storm clouds like a boat in a blue sea.",
  },
  {
    roman: "II",
    title: "«Заповіт»",
    subtitle: "Testament · Pereyaslav, 1845",
    ukrainian: [
      "Щоб лани широкополі,",
      "І Дніпро, і кручі",
      "Було видно, було чути,",
      "Як реве ревучий.",
    ],
    english:
      "Lay me upon a steppe burial mound in dear Ukraine, that the broad plains, and the Dnipro, and its steep cliffs may be seen — and heard as the roaring river roars.",
  },
  {
    roman: "III",
    title: "«Думи мої, думи мої»",
    subtitle: "Kobzar Opening · 1840",
    ukrainian: [
      "Думи мої, думи мої,",
      "Лихо мені з вами!",
      "Нащо стали на папері",
      "Сумними рядами?..",
    ],
    english:
      "My thoughts, my thoughts, woe is me with you! Why have you ranged yourselves upon the paper in sorrowful lines?",
  },
  {
    roman: "IV",
    title: "«Садок вишневий коло хати»",
    subtitle: "In the Casemate · 1847",
    ukrainian: [
      "Садок вишневий коло хати,",
      "Хрущі над вишнями гудуть...",
      "Сім’я вечеря коло хати,",
      "Вечірня зіронька встає.",
    ],
    english:
      "A cherry orchard beside the white cottage, beetles humming over the blossoms; the family sups at dusk while the evening star ascends.",
  },
  {
    roman: "V",
    title: "«І мертвим, і живим…»",
    subtitle: "Epistle (1845) & Picturesque Ukraine (1844)",
    ukrainian: [
      "Учітесь, читайте,",
      "І чужому научайтесь,",
      "Й свого не цурайтесь!",
    ],
    english:
      "Study and read, learn from other lands as well, yet never forsake your own heritage — in living word, oil canvas, and copperplate aquatint.",
  },
];

/** Engraved Kobza / Bandura + Kalyna (guelder-rose) crest SVG */
function KobzarCrestSvg({ className = "dn-crest-svg" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 76"
      fill="none"
      aria-hidden="true"
    >
      {/* Left kalyna branch with berries */}
      <path
        d="M52 54 Q30 50 14 34"
        stroke="#c98e32"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M28 45 Q18 44 12 52 Q21 55 29 49 Z"
        fill="#274c43"
        stroke="#e6be53"
        strokeWidth="0.9"
      />
      <path
        d="M36 47 Q28 36 18 33 Q24 44 34 48 Z"
        fill="#2b554a"
        stroke="#e6be53"
        strokeWidth="0.9"
      />
      <circle cx="17" cy="40" r="3.1" fill="#c93135" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="23" cy="36" r="2.8" fill="#e04646" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="24" cy="43" r="2.9" fill="#b32429" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="12" cy="46" r="2.5" fill="#c93135" stroke="#fae18c" strokeWidth="0.5" />

      {/* Right kalyna branch with berries */}
      <path
        d="M68 54 Q90 50 106 34"
        stroke="#c98e32"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M92 45 Q102 44 108 52 Q99 55 91 49 Z"
        fill="#274c43"
        stroke="#e6be53"
        strokeWidth="0.9"
      />
      <path
        d="M84 47 Q92 36 102 33 Q96 44 86 48 Z"
        fill="#2b554a"
        stroke="#e6be53"
        strokeWidth="0.9"
      />
      <circle cx="103" cy="40" r="3.1" fill="#c93135" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="97" cy="36" r="2.8" fill="#e04646" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="96" cy="43" r="2.9" fill="#b32429" stroke="#fae18c" strokeWidth="0.6" />
      <circle cx="108" cy="46" r="2.5" fill="#c93135" stroke="#fae18c" strokeWidth="0.5" />

      {/* Central Bandura / Kobza instrument silhouette */}
      <g transform="translate(60, 38) rotate(-14)">
        {/* Neck & scroll */}
        <rect x="-2.2" y="-31" width="4.4" height="22" rx="1.2" fill="#9d7827" stroke="#fae18c" strokeWidth="0.9" />
        <circle cx="0" cy="-32" r="3.4" fill="#c93135" stroke="#fae18c" strokeWidth="1" />
        {/* Pear body with asymmetric treble wing */}
        <path
          d="M-3 -10 C-14 -7 -17 12 -11 22 C-5 30 9 30 14 21 C18 13 15 -4 7 -9 C4 -10 2 -13 2 -10 Z"
          fill="#261717"
          stroke="#e6be53"
          strokeWidth="1.4"
        />
        {/* Soundhole rosette */}
        <circle cx="-1" cy="7" r="4.6" fill="#081326" stroke="#e6be53" strokeWidth="1" />
        <circle cx="-1" cy="7" r="1.8" fill="#c93135" />
        {/* Strings */}
        <line x1="-2.2" y1="-26" x2="-3.5" y2="22" stroke="#fae18c" strokeOpacity="0.65" strokeWidth="0.6" />
        <line x1="-0.5" y1="-26" x2="-1" y2="23" stroke="#fae18c" strokeOpacity="0.65" strokeWidth="0.6" />
        <line x1="1.2" y1="-26" x2="1.5" y2="23" stroke="#fae18c" strokeOpacity="0.65" strokeWidth="0.6" />
        <line x1="4" y1="-8" x2="5" y2="21" stroke="#fae18c" strokeOpacity="0.5" strokeWidth="0.55" />
        <line x1="7" y1="-5" x2="8.5" y2="19" stroke="#fae18c" strokeOpacity="0.5" strokeWidth="0.55" />
      </g>

      {/* Eight-pointed Zirka star above */}
      <path
        d="M60 3 L61.8 8.2 L67 10 L61.8 11.8 L60 17 L58.2 11.8 L53 10 L58.2 8.2 Z"
        fill="#fae18c"
      />
    </svg>
  );
}

/**
 * Interactive illuminated Kobzar masthead rendered at the top of the blog
 * index exclusively in Dnipro theme.
 */
export function DniproMasthead() {
  const { themeMode, isHydrated } = useGlobalColorScheme();
  const [plateIdx, setPlateIdx] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  if (!isHydrated || themeMode !== "dnipro") {
    return null;
  }

  const plate = MASTERPIECES[plateIdx];
  const prevPlate = () =>
    setPlateIdx((i) => (i - 1 + MASTERPIECES.length) % MASTERPIECES.length);
  const nextPlate = () =>
    setPlateIdx((i) => (i + 1) % MASTERPIECES.length);

  return (
    <section
      className={`dn-masthead${collapsed ? " is-collapsed" : ""}`}
      aria-label="Taras Shevchenko Kobzar Masterpieces"
    >
      <div className="dn-masthead__top">
        <div className="dn-masthead__kicker">
          <span className="dn-star-glyph" aria-hidden="true">✦</span>
          <span>КОБЗАР · ТАРАС ШЕВЧЕНКО (1814–1861)</span>
          <span className="dn-star-glyph" aria-hidden="true">✦</span>
        </div>
        <button
          type="button"
          className="dn-masthead__toggle"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
        >
          {collapsed ? "Expand Verse" : "Minimize"}
        </button>
      </div>

      {!collapsed && (
        <>
          <div className="dn-masthead__body">
            <KobzarCrestSvg className="dn-masthead__crest" />
            <div className="dn-masthead__verse">
              <div className="dn-masthead__work">
                <strong>{plate.title}</strong>
                <span>{plate.subtitle}</span>
              </div>
              <blockquote className="dn-masthead__ukrainian">
                {plate.ukrainian.map((line, idx) => (
                  <span key={idx} className="dn-masthead__line">
                    {line}
                  </span>
                ))}
              </blockquote>
              <p className="dn-masthead__english">{plate.english}</p>
            </div>
          </div>

          <div className="dn-masthead__controls">
            <button
              type="button"
              className="dn-plate-nav"
              onClick={prevPlate}
              aria-label="Previous masterpiece verse"
            >
              ‹
            </button>
            <div className="dn-plate-tabs" role="tablist" aria-label="Shevchenko masterpieces">
              {MASTERPIECES.map((item, idx) => (
                <button
                  key={item.roman}
                  type="button"
                  role="tab"
                  aria-selected={idx === plateIdx}
                  className={`dn-plate-tab${idx === plateIdx ? " is-active" : ""}`}
                  onClick={() => setPlateIdx(idx)}
                  title={`${item.title} (${item.subtitle})`}
                >
                  {item.roman}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="dn-plate-nav"
              onClick={nextPlate}
              aria-label="Next masterpiece verse"
            >
              ›
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * Engraved Kobzar & Picturesque Ukraine colophon rendered below single articles
 * exclusively in Dnipro theme.
 */
export function DniproColophon() {
  const { themeMode, isHydrated } = useGlobalColorScheme();

  if (!isHydrated || themeMode !== "dnipro") {
    return null;
  }

  return (
    <aside className="dn-colophon" aria-label="Dnipro literary colophon">
      <KobzarCrestSvg className="dn-colophon__crest" />
      <p className="dn-colophon__quote">
        «Щоб лани широкополі, і Дніпро, і кручі було видно, було чути, як реве ревучий.»
      </p>
      <div className="dn-colophon__meta">
        <span>Кобзар · Тарас Шевченко</span>
        <span aria-hidden="true">◆</span>
        <span>Живописна Україна · Офорт і Слово</span>
      </div>
    </aside>
  );
}

/**
 * Compact etched folio header rendered at the top of the About page
 * exclusively in Dnipro theme.
 */
export function DniproAboutRibbon() {
  const { themeMode, isHydrated } = useGlobalColorScheme();

  if (!isHydrated || themeMode !== "dnipro") {
    return null;
  }

  return (
    <div className="dn-about-ribbon" aria-hidden="true">
      <span>✦ ЖИВОПИСНА УКРАЇНА · ФОЛІО ✦</span>
    </div>
  );
}
