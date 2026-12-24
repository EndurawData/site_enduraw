/** Décor du quiz de Noël, redessiné d'après les stories du calendrier de l'avent. */

/** Ruban et nœud, dans l'angle haut droit de la scène. */
export function Ribbon() {
  return (
    <svg className="noel-ribbon" viewBox="0 0 440 440" aria-hidden="true">
      <path className="noel-red" d="M0 0H120L440 320V440Z" />
      <path className="noel-ribbon__line" d="M14 0 440 426M106 0 440 334" />
      <path className="noel-green" d="M276 146 148 202l44 6-18 26 112-70ZM290 160l-82 108 30-8 4 34 60-124Z" />
      <path
        className="noel-bow"
        d="M284 152C228 146 194 78 214 56c30-28 86 24 74 96ZM288 156c6 56 74 90 96 70 28-30-24-86-96-74Z"
      />
      <path className="noel-green" d="m286 130 26 26-26 26-26-26Z" />
    </svg>
  );
}

const FLAKE = "M0-40V40M-35-20 35 20M-35 20 35-20M-9-33 0-25 9-33M-9 33 0 25 9 33M-33-9-24-14-24-25M33 9 24 14 24 25M-33 9-24 14-24 25M33-9 24-14 24-25";

type Dot = readonly [x: number, y: number, r: number];

/** Neige immobile, tenue à l'écart du texte : une bande en haut, une en bas,
 *  et les côtés quand l'écran est assez large. En pourcentage de la bande. */
const SNOW: { band: "top" | "sides" | "bottom"; dots: Dot[] }[] = [
  { band: "top", dots: [[6, 45, 2], [16, 88, 1.5], [27, 18, 2], [38, 14, 1.5], [47, 22, 2.5], [59, 10, 1.5], [68, 20, 2]] },
  { band: "sides", dots: [[4, 12, 2], [13, 30, 3], [7, 52, 2], [19, 66, 1.5], [10, 78, 2], [94, 34, 2], [86, 48, 1.5], [95, 62, 2.5], [84, 76, 2]] },
  { band: "bottom", dots: [[30, 45, 1.5], [44, 80, 2], [57, 40, 1.5], [71, 70, 2], [83, 35, 1.5], [94, 75, 2.5]] },
];

export function Snow() {
  return (
    <div className="noel-snow" aria-hidden="true">
      {SNOW.map(({ band, dots }) => (
        <svg key={band} className={`noel-snow__band noel-snow__band--${band}`}>
          {dots.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={`${x}%`} cy={`${y}%`} r={r} />
          ))}
        </svg>
      ))}
      <svg className="noel-flake noel-flake--a" viewBox="-42 -42 84 84">
        <path d={FLAKE} />
      </svg>
      <svg className="noel-flake noel-flake--b" viewBox="-42 -42 84 84">
        <path d={FLAKE} />
      </svg>
    </div>
  );
}

/** `lit` : allumée en couleurs, avant et après le jeu. */
export type Bulb = "lit" | "off" | "current" | "on";

/** Points du fil (courbe de Bézier) où pendent les cinq ampoules. */
const HANGS = [0.1, 0.3, 0.5, 0.7, 0.9].map((u) => ({ x: 400 * u, y: 8 + 2 * u * (1 - u) * 60 }));

/** La guirlande des stories sert de progression : une ampoule par question. */
export function Garland({ bulbs }: { bulbs: Bulb[] }) {
  return (
    <svg className="noel-garland" viewBox="0 0 400 74" aria-hidden="true">
      <path className="noel-garland__wire" d="M0 8Q200 68 400 8" />
      {bulbs.map((bulb, i) => (
        <g key={i} className="noel-bulb" data-state={bulb} transform={`translate(${HANGS[i].x} ${HANGS[i].y})`}>
          <rect x="-4" y="-2" width="8" height="7" />
          <ellipse cy="16" rx="7.5" ry="12" />
        </g>
      ))}
    </svg>
  );
}
