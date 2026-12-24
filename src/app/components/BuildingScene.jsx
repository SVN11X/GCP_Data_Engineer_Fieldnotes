import React from 'react';

const COPY = {
  en: {
    alt: 'A person holds a key card in front of a building with three doors. The card opens the first door, the sales bucket. The other two doors stay locked.',
    parts: [
      ['Who (principal)', 'the person or program that asks to enter.'],
      ['What (role)', 'the key card. It says what they may do, for example only read.'],
      ['Where (resource)', 'the door. This card opens the sales bucket, and the other doors stay locked.'],
    ],
  },
  es: {
    alt: 'Una persona sostiene una tarjeta de acceso frente a un edificio con tres puertas. La tarjeta abre la primera puerta, el bucket de ventas. Las otras dos siguen cerradas.',
    parts: [
      ['Quién (principal)', 'la persona o el programa que pide entrar.'],
      ['Qué (rol)', 'la tarjeta. Dice qué puede hacer, por ejemplo solo leer.'],
      ['Dónde (recurso)', 'la puerta. Esta tarjeta abre el bucket de ventas y las otras puertas siguen cerradas.'],
    ],
  },
};

const DOORS = [
  { x: 176, icon: 'cloud-storage', open: true },
  { x: 236, icon: 'bigquery' },
  { x: 296, icon: 'cloud-sql' },
];

function Badge({ x, y, n }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill="#1d4ed8" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#ffffff">{n}</text>
    </g>
  );
}

/* The key card comparison of the IAM lesson. See docs/decisions/0019. */
export default function BuildingScene({ lang }) {
  const copy = COPY[lang === 'es' ? 'es' : 'en'];
  return (
    <figure className="grid max-w-3xl items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 md:grid-cols-[1.2fr_1fr]">
      <svg viewBox="0 0 360 214" width="360" height="214" role="img" aria-label={copy.alt} className="h-auto w-full">
        <rect x="150" y="22" width="200" height="172" rx="6" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="2" />
        <rect x="142" y="14" width="216" height="12" rx="3" fill="var(--border-strong)" />
        {DOORS.map(d => (
          <g key={d.icon}>
            <rect x={d.x - 14} y="38" width="28" height="18" rx="2" fill="var(--accent-soft)" stroke="var(--border-strong)" />
            <image href={`./assets/icons/gcp/${d.icon}.svg`} x={d.x - 13} y="70" width="26" height="26" />
            <rect x={d.x - 20} y="106" width="40" height="88" fill={d.open ? 'var(--accent-soft)' : 'var(--surface)'} stroke={d.open ? 'var(--success)' : 'var(--border-strong)'} strokeWidth="2.5" />
            {d.open ? (
              <path d={`M${d.x + 20} 106 L${d.x + 4} 114 V202 L${d.x + 20} 194 Z`} fill="var(--success)" />
            ) : (
              <g>
                <path d={`M${d.x - 5} 148 v-5 a5 5 0 0 1 10 0 v5`} fill="none" stroke="var(--danger)" strokeWidth="2.5" />
                <rect x={d.x - 8} y="148" width="16" height="13" rx="2" fill="var(--danger)" />
              </g>
            )}
          </g>
        ))}
        <path d="M4 194 H356" stroke="var(--border-strong)" strokeWidth="2" />
        <circle cx="42" cy="92" r="15" fill="var(--fg-muted)" />
        <path d="M22 194 V132 a20 18 0 0 1 40 0 V194 Z" fill="var(--fg-muted)" />
        <path d="M56 136 L88 142" stroke="var(--fg-muted)" strokeWidth="9" strokeLinecap="round" />
        <rect x="84" y="130" width="32" height="22" rx="3" fill="var(--accent)" />
        <path d="M89 145 h12" stroke="var(--bg)" strokeWidth="2.5" />
        <path d="M122 141 H144" stroke="var(--success)" strokeWidth="3" strokeDasharray="5 4" />
        <path d="M143 135 l9 6 -9 6 Z" fill="var(--success)" />
        <Badge x={42} y={62} n={1} />
        <Badge x={100} y={114} n={2} />
        <Badge x={156} y={106} n={3} />
      </svg>
      <figcaption>
        <ol className="space-y-2 text-sm leading-relaxed text-[var(--fg)]">
          {copy.parts.map(([name, text], i) => (
            <li key={name} className="flex gap-2.5">
              <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{i + 1}</span>
              <span><strong>{name}:</strong> {text}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
