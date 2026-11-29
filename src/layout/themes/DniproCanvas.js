import React from "react";
import { useGlobalColorScheme } from "@/layout/theme";

/**
 * Living atmospheric diorama for the Dnipro theme — Taras Shevchenko's
 * storm night on the wide river ("Причинна", "Заповіт", "Живописна Україна").
 * Renders only after hydration when themeMode === "dnipro" so no other
 * theme pays any DOM or visual cost.
 */
export default function DniproCanvas() {
  const { themeMode, isHydrated } = useGlobalColorScheme();

  if (!isHydrated || themeMode !== "dnipro") {
    return null;
  }

  return (
    <div className="dn-canvas" aria-hidden="true">
      {/* Subtle copperplate aquatint crosshatch & twinkling steppe stars */}
      <svg
        className="dn-sky-texture"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern
            id="dn-etch-hatch"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(32)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="16"
              stroke="#dbe6f8"
              strokeOpacity="0.032"
              strokeWidth="0.7"
            />
            <line
              x1="8"
              y1="0"
              x2="8"
              y2="16"
              stroke="#e6be53"
              strokeOpacity="0.02"
              strokeWidth="0.6"
            />
          </pattern>
          <radialGradient id="dn-star-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fae18c" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#e6be53" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#e6be53" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1440" height="900" fill="url(#dn-etch-hatch)" />

        {/* Steppe stars & the bright Evening Star ("Вечірня зіронька встає") */}
        <g className="dn-stars-group" fill="#eef3fc">
          <circle cx="96" cy="108" r="1.4" opacity="0.8" />
          <circle cx="188" cy="64" r="1.1" opacity="0.55" />
          <circle cx="294" cy="144" r="1.6" opacity="0.75" />
          <circle cx="412" cy="82" r="1.0" opacity="0.5" />
          <circle cx="536" cy="126" r="1.3" opacity="0.65" />
          <circle cx="662" cy="54" r="1.1" opacity="0.55" />
          <circle cx="798" cy="96" r="1.4" opacity="0.7" />
          <circle cx="932" cy="48" r="1.2" opacity="0.6" />
          <circle cx="1058" cy="138" r="1.5" opacity="0.75" />
          <circle cx="1328" cy="92" r="1.3" opacity="0.7" />
          <circle cx="142" cy="248" r="1.1" opacity="0.45" />
          <circle cx="348" cy="222" r="1.3" opacity="0.5" />
          <circle cx="1296" cy="238" r="1.2" opacity="0.55" />
          <circle cx="1394" cy="166" r="1.5" opacity="0.65" />
        </g>

        {/* Eight-pointed Ukrainian Zirka / Evening Star */}
        <g className="dn-evening-star" transform="translate(226, 134)">
          <circle cx="0" cy="0" r="22" fill="url(#dn-star-glow)" />
          <path
            d="M0 -11 L2.2 -2.2 L11 0 L2.2 2.2 L0 11 L-2.2 2.2 L-11 0 L-2.2 -2.2 Z"
            fill="#fae18c"
            opacity="0.92"
          />
          <path
            d="M-6 -6 L0 -1.5 L6 -6 L1.5 0 L6 6 L0 1.5 L-6 6 L-1.5 0 Z"
            fill="#fff3cb"
            opacity="0.65"
          />
        </g>
      </svg>

      {/* Forked lightning crackling inside the upper storm front */}
      <svg
        className="dn-lightning-svg"
        viewBox="0 0 1440 620"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <filter id="dn-bolt-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g className="dn-bolt-primary" filter="url(#dn-bolt-glow)">
          <path
            d="M272 18 L244 96 L286 112 L236 218 L266 232 L210 342"
            fill="none"
            stroke="#d8ecff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M258 134 L208 178 L216 214"
            fill="none"
            stroke="#9fd3f6"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M248 216 L296 266 L286 302"
            fill="none"
            stroke="#9fd3f6"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
        <g className="dn-bolt-secondary" filter="url(#dn-bolt-glow)">
          <path
            d="M1110 28 L1132 94 L1096 114 L1138 198 L1112 216 L1146 286"
            fill="none"
            stroke="#d8ecff"
            strokeWidth="2.0"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M1116 142 L1068 186"
            fill="none"
            stroke="#9fd3f6"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {/* Pale moon ("блідий місяць") drifting & disappearing behind storm clouds */}
      <div className="dn-moon-stage">
        <div className="dn-moon-corona" />
        <svg className="dn-moon-orb" viewBox="0 0 120 120">
          <defs>
            <radialGradient id="dn-moon-surface" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#fff7dc" />
              <stop offset="55%" stopColor="#f2da8e" />
              <stop offset="100%" stopColor="#bfa054" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="40" fill="url(#dn-moon-surface)" />
          {/* Engraved lunar shading */}
          <circle cx="48" cy="46" r="8" fill="#c7ab62" opacity="0.24" />
          <circle cx="72" cy="54" r="11" fill="#b8984c" opacity="0.2" />
          <circle cx="56" cy="74" r="6" fill="#c7ab62" opacity="0.22" />
          <circle cx="40" cy="62" r="4" fill="#b8984c" opacity="0.18" />
          <path
            d="M28 48 Q48 34 74 40"
            fill="none"
            stroke="#fffbe9"
            strokeWidth="1.1"
            strokeOpacity="0.45"
          />
        </svg>

        {/* Cloud banks sweeping across the pale moon */}
        <svg className="dn-clouds-back" viewBox="0 0 520 160">
          <path
            d="M10 118 Q48 82 96 96 Q134 52 204 66 Q256 30 326 60 Q388 46 436 82 Q478 78 510 114 L510 152 L10 152 Z"
            fill="#0b1a33"
            fillOpacity="0.78"
          />
          <path
            d="M30 112 Q92 78 158 92 Q220 56 296 78 Q364 58 430 92 Q470 84 498 112"
            fill="none"
            stroke="#8bb9df"
            strokeOpacity="0.22"
            strokeWidth="1.6"
          />
        </svg>
        <svg className="dn-clouds-front" viewBox="0 0 540 160">
          <path
            d="M0 124 Q54 90 116 102 Q178 62 248 84 Q306 54 378 78 Q438 64 490 98 Q518 96 540 124 L540 158 L0 158 Z"
            fill="#050d1c"
            fillOpacity="0.88"
          />
          <path
            d="M38 114 Q114 82 192 98 Q272 68 350 90 Q422 72 490 104"
            fill="none"
            stroke="#f2da8e"
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Driving diagonal storm rain */}
      <div className="dn-rain-sheet" />

      {/* Panoramic Dnipro Horizon: Cliffs (Кручі), Kurhan, Cupolas, Willows, Roaring Mountain Waves & Pitching Boat */}
      <svg
        className="dn-panorama"
        viewBox="0 0 1440 360"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="dn-river-depths" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#081a34" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#0c284a" stopOpacity="0.97" />
            <stop offset="100%" stopColor="#030a16" stopOpacity="1" />
          </linearGradient>

          <linearGradient id="dn-moonpath" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#f8e192" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#d8b55b" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0c284a" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="dn-cliff-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#132543" />
            <stop offset="55%" stopColor="#0a162b" />
            <stop offset="100%" stopColor="#040b18" />
          </linearGradient>

          <linearGradient id="dn-wave-mid-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#173a61" />
            <stop offset="35%" stopColor="#0d2644" />
            <stop offset="100%" stopColor="#061224" />
          </linearGradient>

          <linearGradient id="dn-wave-fore-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0b203b" />
            <stop offset="100%" stopColor="#020711" />
          </linearGradient>
        </defs>

        {/* Distant stormy river mist band & moonpath shimmer */}
        <rect x="0" y="198" width="1440" height="162" fill="url(#dn-river-depths)" />
        <polygon points="880,198 1120,198 1220,360 760,360" fill="url(#dn-moonpath)" />

        {/* Moonlit water shimmer ripples */}
        <g stroke="#f5dc8c" strokeLinecap="round" opacity="0.28">
          <line x1="940" y1="212" x2="1055" y2="212" strokeWidth="1.5" />
          <line x1="905" y1="224" x2="1078" y2="224" strokeWidth="1.8" />
          <line x1="875" y1="238" x2="1095" y2="238" strokeWidth="2.1" />
          <line x1="850" y1="255" x2="1125" y2="255" strokeWidth="2.4" />
          <line x1="890" y1="274" x2="1060" y2="274" strokeWidth="1.8" />
        </g>

        {/* FAR LEFT BANK: Steep Dnipro Cliffs (Кручі), Steppe Burial Mound (Могила) + Cossack Cross, Windmill (Вітряк) & Cottage */}
        <g className="dn-left-bluff">
          {/* Distant steppe ridge with windmill ("Катерина") */}
          <path
            d="M0 166 Q68 152 142 158 Q216 146 286 168 L368 208 L0 218 Z"
            fill="#0b182e"
          />
          {/* Steppe Windmill silhouette */}
          <g transform="translate(86, 122)" fill="#0c1b33" stroke="#9fc4e6" strokeOpacity="0.2" strokeWidth="0.8">
            <polygon points="8,40 13,12 23,12 28,40" />
            <polygon points="10,12 18,4 26,12" />
            <g className="dn-windmill-sails" transform="translate(18, 16)">
              <line x1="-18" y1="-16" x2="18" y2="16" stroke="#182e52" strokeWidth="1.8" />
              <line x1="16" y1="-18" x2="-16" y2="18" stroke="#182e52" strokeWidth="1.8" />
              <polygon points="-18,-16 -12,-14 -5,-4 -9,-2" fill="#182e52" opacity="0.85" />
              <polygon points="18,16 12,14 5,4 9,2" fill="#182e52" opacity="0.85" />
              <polygon points="16,-18 14,-12 4,-5 2,-9" fill="#182e52" opacity="0.85" />
              <polygon points="-16,18 -14,12 -4,5 -2,9" fill="#182e52" opacity="0.85" />
            </g>
          </g>

          {/* Main Steep Dnipro Bluff ("Кручі" from Заповіт) */}
          <path
            d="M0 136 Q42 128 84 134 Q138 112 192 126 Q244 138 288 164 Q334 192 384 218 L0 226 Z"
            fill="url(#dn-cliff-grad)"
          />
          {/* Cliff strata & moonlight rim */}
          <path
            d="M4 138 Q62 128 116 124 Q164 114 212 130 Q268 152 332 192"
            fill="none"
            stroke="#8cc0e4"
            strokeOpacity="0.22"
            strokeWidth="1.3"
          />
          <path
            d="M24 176 L92 168 L138 184 L196 172 L256 196"
            fill="none"
            stroke="#1f3b64"
            strokeWidth="1.2"
          />

          {/* Kurhan burial mound ("Мене на могилі") with Cossack Cross */}
          <path
            d="M126 125 Q162 96 198 126 Z"
            fill="#0b172c"
            stroke="#c6a95b"
            strokeOpacity="0.25"
            strokeWidth="0.9"
          />
          <g transform="translate(162, 76)" stroke="#d9be71" strokeOpacity="0.58" strokeWidth="1.8" strokeLinecap="round">
            <line x1="0" y1="0" x2="0" y2="30" />
            <line x1="-8" y1="9" x2="8" y2="9" />
            <circle cx="0" cy="9" r="3.4" fill="none" strokeWidth="1" />
          </g>

          {/* Sleeping village cottage ("Хата") with warm hearth glow */}
          <g transform="translate(226, 152)">
            <polygon points="0,18 16,6 34,18" fill="#071020" />
            <rect x="4" y="18" width="26" height="14" fill="#091529" />
            <rect x="10" y="21" width="5" height="5" fill="#f0bd59" opacity="0.82" />
            <rect x="20" y="21" width="4" height="5" fill="#e59240" opacity="0.65" />
          </g>
        </g>

        {/* FAR RIGHT BANK: Wooded Kyiv / Kaniv Cliffs & Ukrainian Baroque Church Cupolas ("Видубичі") */}
        <g className="dn-right-bluff">
          <path
            d="M1040 218 Q1100 186 1166 154 Q1226 122 1284 128 Q1346 116 1440 132 L1440 226 Z"
            fill="url(#dn-cliff-grad)"
          />
          <path
            d="M1054 212 Q1132 168 1218 134 Q1290 120 1372 128 L1440 133"
            fill="none"
            stroke="#e8cf86"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />

          {/* Ukrainian Baroque Three-Domed Church Silhouette */}
          <g transform="translate(1248, 72)" fill="#071122">
            {/* Main nave & towers */}
            <rect x="12" y="34" width="44" height="28" />
            <rect x="2" y="42" width="14" height="20" />
            <rect x="52" y="40" width="14" height="22" />
            {/* Central pear-shaped cupola ("Баня") */}
            <path d="M26 34 Q24 22 34 16 Q44 22 42 34 Z" />
            <path d="M30 17 Q34 10 38 17 Z" />
            <line x1="34" y1="4" x2="34" y2="12" stroke="#e6be53" strokeOpacity="0.65" strokeWidth="1.2" />
            <line x1="31" y1="7" x2="37" y2="7" stroke="#e6be53" strokeOpacity="0.65" strokeWidth="1.1" />
            {/* Side cupolas */}
            <path d="M5 42 Q4 32 9 28 Q14 32 13 42 Z" />
            <line x1="9" y1="21" x2="9" y2="28" stroke="#e6be53" strokeOpacity="0.55" strokeWidth="1" />
            <line x1="6.5" y1="24" x2="11.5" y2="24" stroke="#e6be53" strokeOpacity="0.55" strokeWidth="1" />
            <path d="M55 40 Q54 30 59 26 Q64 30 63 40 Z" />
            <line x1="59" y1="19" x2="59" y2="26" stroke="#e6be53" strokeOpacity="0.55" strokeWidth="1" />
            <line x1="56.5" y1="22" x2="61.5" y2="22" stroke="#e6be53" strokeOpacity="0.55" strokeWidth="1" />
            {/* Warm candlelight lancet windows */}
            <rect x="32" y="42" width="4" height="9" rx="2" fill="#e6b050" opacity="0.6" />
            <rect x="22" y="45" width="3" height="7" rx="1.5" fill="#e6b050" opacity="0.45" />
            <rect x="43" y="45" width="3" height="7" rx="1.5" fill="#e6b050" opacity="0.45" />
          </g>
        </g>

        {/* BACK WAVE SWELL ("Горами хвилю підійма") */}
        <g className="dn-wave-back">
          <path
            d="M-120 226 Q-20 198 80 226 Q180 250 280 218 Q380 186 480 222 Q580 252 680 216 Q780 184 880 220 Q980 252 1080 216 Q1180 186 1280 222 Q1380 250 1480 218 Q1580 192 1680 226 L1680 360 L-120 360 Z"
            fill="#0a2240"
            fillOpacity="0.86"
          />
          <path
            d="M-120 226 Q-20 198 80 226 Q180 250 280 218 Q380 186 480 222 Q580 252 680 216 Q780 184 880 220 Q980 252 1080 216 Q1180 186 1280 222 Q1380 250 1480 218 Q1580 192 1680 226"
            fill="none"
            stroke="#7eb4db"
            strokeOpacity="0.34"
            strokeWidth="1.8"
          />
        </g>

        {/* COSSACK BOAT / CHOVEN ("Неначе човен в синім морі, то виринав, то потопав") */}
        <g className="dn-choven-wrap" transform="translate(740, 232)">
          <g className="dn-choven">
            {/* Curved wooden Cossack hull */}
            <path
              d="M-38 -2 Q-18 14 2 14 Q26 14 44 -5 Q32 4 4 4 Q-22 4 -38 -2 Z"
              fill="#040914"
              stroke="#e6be53"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            {/* Prow ornament & mast */}
            <line x1="2" y1="-28" x2="2" y2="5" stroke="#0b1528" strokeWidth="2.2" />
            {/* Wind-filled storm sail */}
            <path
              d="M2 -26 Q24 -14 14 2 Q4 0 2 -2 Z"
              fill="#192e4f"
              fillOpacity="0.88"
              stroke="#f2da8e"
              strokeOpacity="0.32"
              strokeWidth="1"
            />
            {/* Tiny warm lantern on stern */}
            <circle cx="-24" cy="-3" r="2.2" fill="#fae18c" opacity="0.9" />
            <circle cx="-24" cy="-3" r="6" fill="#e6be53" opacity="0.28" />
          </g>
        </g>

        {/* MID ROARING MOUNTAIN WAVES WITH CURLING FOAM CRESTS */}
        <g className="dn-wave-mid">
          <path
            d="M-160 264 Q-50 212 60 258 Q165 294 260 242 Q355 190 475 248 Q585 296 690 238 Q795 186 910 246 Q1020 298 1125 236 Q1230 184 1345 246 Q1455 294 1565 240 L1565 360 L-160 360 Z"
            fill="url(#dn-wave-mid-grad)"
          />
          {/* Whitecap foam ridges */}
          <path
            d="M-160 264 Q-50 212 60 258 Q165 294 260 242 Q355 190 475 248 Q585 296 690 238 Q795 186 910 246 Q1020 298 1125 236 Q1230 184 1345 246 Q1455 294 1565 240"
            fill="none"
            stroke="#a8d7f5"
            strokeOpacity="0.52"
            strokeWidth="2.4"
          />
          <path
            d="M325 208 Q365 196 410 214 M765 204 Q810 192 852 212 M1200 202 Q1242 190 1286 210"
            fill="none"
            stroke="#e9f4fc"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* BENDING WEEPING WILLOWS ("Додолу верби гне високі") & CREAKING ASH TREE WITH OWL ("Сичі в гаю", "Та ясен раз у раз скрипів") */}
        <g className="dn-willows-left">
          {/* Crooked ancient ash tree ("Ясен") with Owl ("Сич") */}
          <path
            d="M34 360 Q46 270 30 186 Q24 148 52 104 Q64 138 56 176 Q78 148 116 130 Q92 158 64 192 Q54 276 58 360 Z"
            fill="#040914"
          />
          {/* Perched owl silhouette */}
          <g transform="translate(88, 128)" fill="#040914">
            <ellipse cx="0" cy="4" rx="5.5" ry="7.5" />
            <circle cx="0" cy="-4" r="4.5" />
            <polygon points="-4,-7 -2,-11 0,-7" />
            <polygon points="0,-7 2,-11 4,-7" />
            <circle cx="-1.6" cy="-4.5" r="0.9" fill="#fae18c" />
            <circle cx="1.6" cy="-4.5" r="0.9" fill="#fae18c" />
          </g>

          {/* Tall weeping willow bowed horizontally toward the river by the gale */}
          <path
            d="M0 360 Q28 240 62 172 Q96 112 162 118 Q112 138 78 192 Q48 258 36 360 Z"
            fill="#030812"
          />
          <g className="dn-willow-fronds-left" fill="none" stroke="#060f1f" strokeWidth="2.4" strokeLinecap="round">
            <path d="M98 142 Q142 178 182 246" />
            <path d="M114 130 Q168 164 214 236" />
            <path d="M132 122 Q196 154 244 228" />
            <path d="M150 118 Q218 148 272 214" />
            <path d="M160 118 Q232 142 296 196" />
            <path d="M84 156 Q122 198 152 268" />
            <path d="M124 132 Q178 176 226 254" stroke="#102342" strokeOpacity="0.65" strokeWidth="1.5" />
            <path d="M144 122 Q204 164 256 238" stroke="#102342" strokeOpacity="0.55" strokeWidth="1.4" />
          </g>
        </g>

        <g className="dn-willows-right">
          {/* Right bank tall weeping willow arching fiercely into the wind */}
          <path
            d="M1440 360 Q1404 246 1368 176 Q1330 112 1258 118 Q1312 140 1348 198 Q1380 264 1396 360 Z"
            fill="#030812"
          />
          <g className="dn-willow-fronds-right" fill="none" stroke="#060f1f" strokeWidth="2.4" strokeLinecap="round">
            <path d="M1324 138 Q1272 178 1228 248" />
            <path d="M1308 126 Q1246 164 1196 238" />
            <path d="M1288 120 Q1220 152 1168 224" />
            <path d="M1268 118 Q1196 146 1142 206" />
            <path d="M1340 152 Q1296 196 1262 268" />
            <path d="M1298 126 Q1236 170 1184 244" stroke="#12274a" strokeOpacity="0.6" strokeWidth="1.5" />
          </g>
        </g>

        {/* FOREGROUND SURGING RIVER WAVE */}
        <g className="dn-wave-fore">
          <path
            d="M-120 306 Q20 262 160 304 Q295 340 430 294 Q565 250 700 298 Q835 342 970 292 Q1105 248 1240 296 Q1375 340 1510 292 L1510 360 L-120 360 Z"
            fill="url(#dn-wave-fore-grad)"
          />
          <path
            d="M-120 306 Q20 262 160 304 Q295 340 430 294 Q565 250 700 298 Q835 342 970 292 Q1105 248 1240 296 Q1375 340 1510 292"
            fill="none"
            stroke="#8cc5e8"
            strokeOpacity="0.4"
            strokeWidth="2"
          />
        </g>
      </svg>
    </div>
  );
}
