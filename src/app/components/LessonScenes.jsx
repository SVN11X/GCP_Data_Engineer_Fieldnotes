import React from 'react';

/* Drawings for the comparisons that the lessons make, and for the star schema. See docs/decisions/0019 and 0020. */

const LINE = 'var(--border-strong)';

function Badge({ x, y, n }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill="#1d4ed8" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#ffffff">{n}</text>
    </g>
  );
}

const Obj = ({ name, x, y, size = 30 }) => <image href={`./assets/icons/noto/${name}.svg`} x={x} y={y} width={size} height={size} />;
const Product = ({ name, x, y, size = 26 }) => <image href={`./assets/icons/gcp/${name}.svg`} x={x} y={y} width={size} height={size} />;
const Ground = ({ y = 194 }) => <path d={`M4 ${y} H356`} stroke={LINE} strokeWidth="2" />;

/* x is the center of the body and y the floor. */
function Person({ x, y = 194, scale = 1, color = 'var(--fg-muted)' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color}>
      <circle cx="0" cy="-102" r="15" />
      <path d="M-20 0 V-62 a20 18 0 0 1 40 0 V0 Z" />
    </g>
  );
}

function Arrow({ x1, x2, y, color = 'var(--success)' }) {
  const d = x2 > x1 ? -1 : 1;
  return (
    <g>
      <path d={`M${x1} ${y} H${x2 + d * 8}`} stroke={color} strokeWidth="3" strokeDasharray="5 4" />
      <path d={`M${x2 + d * 9} ${y - 6} L${x2} ${y} L${x2 + d * 9} ${y + 6} Z`} fill={color} />
    </g>
  );
}

const DOORS = [
  { x: 176, icon: 'cloud-storage', open: true },
  { x: 236, icon: 'bigquery' },
  { x: 296, icon: 'cloud-sql' },
];

function KeyCard() {
  return (
    <>
      <rect x="150" y="22" width="200" height="172" rx="6" fill="var(--surface-2)" stroke={LINE} strokeWidth="2" />
      <rect x="142" y="14" width="216" height="12" rx="3" fill={LINE} />
      {DOORS.map(d => (
        <g key={d.icon}>
          <rect x={d.x - 14} y="38" width="28" height="18" rx="2" fill="var(--accent-soft)" stroke={LINE} />
          <Product name={d.icon} x={d.x - 13} y={70} />
          <rect x={d.x - 20} y="106" width="40" height="88" fill={d.open ? 'var(--accent-soft)' : 'var(--surface)'} stroke={d.open ? 'var(--success)' : LINE} strokeWidth="2.5" />
          {d.open
            ? <path d={`M${d.x + 20} 106 L${d.x + 4} 114 V202 L${d.x + 20} 194 Z`} fill="var(--success)" />
            : <Obj name="lock" x={d.x - 13} y={136} size={26} />}
        </g>
      ))}
      <Ground />
      <Person x={42} />
      <path d="M56 136 L88 142" stroke="var(--fg-muted)" strokeWidth="9" strokeLinecap="round" />
      <rect x="84" y="130" width="32" height="22" rx="3" fill="var(--accent)" />
      <path d="M89 145 h12" stroke="var(--bg)" strokeWidth="2.5" />
      <Arrow x1={122} x2={152} y={141} />
      <Badge x={42} y={62} n={1} />
      <Badge x={100} y={114} n={2} />
      <Badge x={156} y={106} n={3} />
    </>
  );
}

function RoadAndKey() {
  return (
    <>
      <rect x="4" y="166" width="262" height="36" fill={LINE} />
      <path d="M12 184 H258" stroke="var(--surface)" strokeWidth="3" strokeDasharray="16 11" />
      <rect x="262" y="40" width="88" height="162" rx="6" fill="var(--surface-2)" stroke={LINE} strokeWidth="2" />
      <rect x="254" y="32" width="104" height="12" rx="3" fill={LINE} />
      <Product name="bigquery" x={291} y={54} size={30} />
      <rect x="282" y="98" width="48" height="104" fill="var(--surface)" stroke={LINE} strokeWidth="2.5" />
      <Obj name="lock" x={291} y={132} size={30} />
      <Person x={44} y={184} />
      <path d="M60 128 L86 122" stroke="var(--fg-muted)" strokeWidth="9" strokeLinecap="round" />
      <Obj name="key" x={82} y={98} size={42} />
      <Arrow x1={136} x2={246} y={146} />
      <Badge x={176} y={184} n={1} />
      <Badge x={106} y={84} n={2} />
      <Badge x={282} y={98} n={3} />
    </>
  );
}

const Table = ({ x }) => (
  <g fill={LINE}>
    <rect x={x} y="140" width="92" height="9" rx="2" />
    <rect x={x + 8} y="149" width="7" height="45" />
    <rect x={x + 77} y="149" width="7" height="45" />
  </g>
);

function Kitchen() {
  return (
    <>
      <Obj name="carrot" x={14} y={110} size={38} />
      <Obj name="tomato" x={46} y={112} size={36} />
      <rect x="10" y="142" width="80" height="52" rx="3" fill="#b45309" />
      <path d="M10 159 H90 M10 176 H90" stroke="#7c2d12" strokeWidth="2.5" />
      <Table x={134} />
      <Obj name="carrot" x={138} y={106} size={34} />
      <Obj name="tomato" x={172} y={108} size={32} />
      <Obj name="check" x={200} y={92} size={24} />
      <Table x={260} />
      <Obj name="salad" x={278} y={86} size={58} />
      <Ground />
      <Arrow x1={98} x2={130} y={122} />
      <Arrow x1={232} x2={264} y={122} />
      <Badge x={50} y={88} n={1} />
      <Badge x={180} y={72} n={2} />
      <Badge x={306} y={68} n={3} />
    </>
  );
}

function Library() {
  return (
    <>
      <rect x="236" y="30" width="116" height="164" rx="6" fill="var(--surface-2)" stroke={LINE} strokeWidth="2" />
      <Product name="cloud-storage" x={281} y={38} />
      {[108, 162].map(y => (
        <g key={y}>
          <Obj name="books" x={252} y={y - 40} size={40} />
          <Obj name="books" x={298} y={y - 40} size={40} />
          <rect x="246" y={y} width="98" height="6" fill={LINE} />
        </g>
      ))}
      <Person x={36} />
      <Person x={176} color="var(--accent)" />
      <rect x="104" y="142" width="104" height="52" rx="3" fill={LINE} />
      <Ground />
      <Obj name="page" x={108} y={104} size={38} />
      <Arrow x1={104} x2={64} y={124} />
      <Arrow x1={232} x2={202} y={112} />
      <Obj name="lock" x={222} y={136} size={28} />
      <Badge x={36} y={62} n={1} />
      <Badge x={176} y={62} n={2} />
      <Badge x={236} y={34} n={3} />
    </>
  );
}

const PLAYERS = [
  { x: 168, icon: 'bigquery', tool: 'violin' },
  { x: 242, icon: 'dataflow', tool: 'trumpet' },
  { x: 316, icon: 'dataproc', tool: 'drum' },
];

function Orchestra() {
  return (
    <>
      <rect x="14" y="174" width="70" height="20" rx="2" fill={LINE} />
      <Person x={48} y={174} color="var(--accent)" />
      <path d="M62 116 L86 98" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round" />
      <path d="M86 98 L114 74" stroke="var(--fg)" strokeWidth="3" strokeLinecap="round" />
      {PLAYERS.map(p => (
        <g key={p.icon}>
          <Product name={p.icon} x={p.x - 15} y={46} size={30} />
          <Person x={p.x} scale={0.9} />
          <Obj name={p.tool} x={p.x - 22} y={134} size={44} />
        </g>
      ))}
      <Ground />
      <Arrow x1={100} x2={138} y={122} />
      <Badge x={48} y={42} n={1} />
      <Badge x={242} y={28} n={2} />
    </>
  );
}

const Till = ({ y, color }) => (
  <g>
    <rect x="296" y={y - 34} width="56" height="34" rx="3" fill={color} />
    <rect x="312" y={y - 52} width="24" height="18" rx="2" fill={LINE} />
  </g>
);

function Checkouts() {
  return (
    <>
      <Till y={96} color={LINE} />
      <Person x={278} y={96} scale={0.55} />
      {[226, 192, 158].map(x => (
        <g key={x}>
          <Obj name="tomato" x={x + 6} y={54} size={16} />
          <Obj name="carrot" x={x + 16} y={52} size={18} />
          <Obj name="cart" x={x} y={60} size={36} />
        </g>
      ))}
      <Person x={136} y={96} scale={0.55} color="var(--accent)" />
      <Obj name="cart" x={86} y={60} size={36} />
      <Person x={52} y={96} scale={0.55} />
      <Person x={22} y={96} scale={0.55} />
      <Ground y={96} />
      <Till y={204} color="var(--success)" />
      <Person x={278} y={204} scale={0.55} color="var(--accent)" />
      <Obj name="cart" x={228} y={168} size={36} />
      <Ground y={204} />
      <Badge x={136} y={18} n={1} />
      <Badge x={210} y={36} n={2} />
      <Badge x={324} y={136} n={3} />
    </>
  );
}

const STAR = [
  { x: 6, y: 8, dot: [130, 84] },
  { x: 270, y: 8, dot: [230, 84] },
  { x: 6, y: 142, dot: [130, 146] },
  { x: 270, y: 142, dot: [230, 146] },
];

function StarSchema() {
  return (
    <>
      {STAR.map((t, i) => (
        <g key={i}>
          <path d={`M${t.dot[0]} ${t.dot[1]} L${t.x === 6 ? 90 : 270} ${t.y + 32}`} stroke="var(--success)" strokeWidth="3" strokeDasharray="5 4" />
          <rect x={t.x} y={t.y} width="84" height="64" rx="5" fill="var(--surface-2)" stroke={LINE} strokeWidth="2" />
        </g>
      ))}
      <Person x={48} y={66} scale={0.45} />
      <Obj name="tomato" x={294} y={22} size={36} />
      <path d="M24 170 V198 H72 V170" fill="var(--surface)" stroke="var(--fg-muted)" strokeWidth="2.5" />
      <path d="M20 170 L27 154 H69 L76 170 Z" fill="var(--accent)" />
      <rect x="42" y="180" width="12" height="18" fill="var(--fg-muted)" />
      <rect x="292" y="156" width="40" height="38" rx="3" fill="var(--surface)" stroke="var(--fg-muted)" strokeWidth="2.5" />
      <path d="M292 167 H332 M302 151 V160 M322 151 V160" stroke="var(--fg-muted)" strokeWidth="2.5" />
      <path d="M300 176 h6 M309 176 h6 M318 176 h6 M300 185 h6 M309 185 h6" stroke="var(--fg-muted)" strokeWidth="4" />
      <rect x="130" y="56" width="100" height="118" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.5" />
      <path d="M130 78 H230 M130 102 H230 M130 126 H230 M130 150 H230 M180 56 V174" stroke="var(--accent)" strokeWidth="1.5" />
      {STAR.map((t, i) => <circle key={i} cx={t.dot[0]} cy={t.dot[1]} r="5" fill="var(--success)" />)}
      <Badge x={180} y={42} n={1} />
      <Badge x={90} y={8 + 6} n={2} />
      <Badge x={110} y={62} n={3} />
    </>
  );
}

const SCENES = {
  'least-privilege:sec-1': {
    Art: KeyCard,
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
  },
  'identity-boundaries:sec-2': {
    Art: RoadAndKey,
    en: {
      alt: 'A person with a key walks along a road to a building with a locked door.',
      parts: [
        ['Network', 'the road. If it is cut, you never reach the door.'],
        ['IAM', 'the key. Without it, you reach the door but you cannot enter.'],
        ['Service', 'the door you want to open, for example BigQuery.'],
      ],
    },
    es: {
      alt: 'Una persona con una llave va por un camino hacia un edificio con la puerta cerrada.',
      parts: [
        ['Red', 'el camino. Si está cortado, nunca llegas a la puerta.'],
        ['IAM', 'la llave. Sin ella, llegas a la puerta pero no puedes entrar.'],
        ['Servicio', 'la puerta que quieres abrir, por ejemplo BigQuery.'],
      ],
    },
  },
  'lake:sec-2': {
    Art: Kitchen,
    en: {
      alt: 'Three places in a kitchen, from left to right: a box with a carrot and a tomato, a table where they are checked, and a table with a salad ready to serve.',
      parts: [
        ['Landing', 'the ingredients arrive. Files exactly as they were sent.'],
        ['Validated', 'you check them. Right columns and types, no broken rows.'],
        ['Curated', 'the plate is ready. Tables that people use for decisions.'],
      ],
    },
    es: {
      alt: 'Tres lugares de una cocina, de izquierda a derecha: una caja con una zanahoria y un tomate, una mesa donde se revisan y una mesa con una ensalada lista para servir.',
      parts: [
        ['Llegada (landing)', 'entran los ingredientes. Archivos tal como los enviaron.'],
        ['Validada', 'los revisas. Columnas y tipos correctos, sin filas dañadas.'],
        ['Curada (curated)', 'el plato está listo. Tablas que la gente usa para decidir.'],
      ],
    },
  },
  'biglake-access:sec-2': {
    Art: Library,
    en: {
      alt: 'A person waits at a library desk. The librarian takes a page from a locked storage room full of books and hands it over.',
      parts: [
        ['Analyst', 'asks at the desk. Has permission on the table in BigQuery.'],
        ['BigLake connection', 'the librarian. Only its account can read the files.'],
        ['Cloud Storage', 'the closed storage room where the files are.'],
      ],
    },
    es: {
      alt: 'Una persona espera en el mostrador de una biblioteca. La persona encargada saca una página de un depósito cerrado lleno de libros y se la entrega.',
      parts: [
        ['Analista', 'pide en el mostrador. Tiene permiso sobre la tabla en BigQuery.'],
        ['Conexión de BigLake', 'la persona encargada. Solo su cuenta puede leer los archivos.'],
        ['Cloud Storage', 'el depósito cerrado donde están los archivos.'],
      ],
    },
  },
  'composer-retries:sec-1': {
    Art: Orchestra,
    en: {
      alt: 'A conductor with a baton directs three musicians. The musicians are BigQuery with a violin, Dataflow with a trumpet and Dataproc with a drum.',
      parts: [
        ['Airflow', 'the conductor. Says who plays and when, but plays no instrument.'],
        ['BigQuery, Dataflow and Dataproc', 'the musicians. They do the heavy work with the data.'],
      ],
    },
    es: {
      alt: 'Una persona con una batuta dirige a tres músicos. Los músicos son BigQuery con un violín, Dataflow con una trompeta y Dataproc con un tambor.',
      parts: [
        ['Airflow', 'dirige la orquesta. Dice quién toca y cuándo, pero no toca ningún instrumento.'],
        ['BigQuery, Dataflow y Dataproc', 'los músicos. Hacen el trabajo pesado con los datos.'],
      ],
    },
  },
  'capacity:sec-4': {
    Art: Checkouts,
    en: {
      alt: 'Two supermarket checkouts. In the first, you wait behind a person who is paying for three carts. In the second, nobody else is in line.',
      parts: [
        ['Interactive priority', 'you are near the front of the line, but you still wait.'],
        ['Heavy query', 'it is already paying with three full carts, and nobody can move it.'],
        ['Separate reservation', 'another checkout, only for you.'],
      ],
    },
    es: {
      alt: 'Dos cajas de supermercado. En la primera esperas detrás de una persona que paga tres carros. En la segunda no hay nadie más en la fila.',
      parts: [
        ['Prioridad interactiva', 'estás cerca del inicio de la fila, pero igual esperas.'],
        ['Consulta pesada', 'ya está pagando tres carros llenos y nadie la puede mover.'],
        ['Reserva separada', 'otra caja, solo para ti.'],
      ],
    },
  },
  'warehouse-model:sec-8': {
    Art: StarSchema,
    en: {
      alt: 'A large sales table in the center. Lines link it to four small tables around it: customer, product, store and date.',
      parts: [
        ['Fact table', 'the sales, with one row for each one.'],
        ['Dimension tables', 'the customer, the product, the store and the date. They describe each sale.'],
        ['ID', 'the line that links a sale with its customer or its store.'],
      ],
    },
    es: {
      alt: 'Una tabla grande de ventas en el centro. Unas líneas la unen con cuatro tablas pequeñas alrededor: cliente, producto, tienda y fecha.',
      parts: [
        ['Tabla de hechos', 'las ventas, con una fila por cada una.'],
        ['Tablas de dimensiones', 'el cliente, el producto, la tienda y la fecha. Describen cada venta.'],
        ['ID', 'la línea que une una venta con su cliente o su tienda.'],
      ],
    },
  },
};

export default function LessonScene({ lessonId, sectionId, lang }) {
  const scene = SCENES[`${lessonId}:${sectionId}`];
  if (!scene) return null;
  const copy = scene[lang === 'es' ? 'es' : 'en'];
  return (
    <figure className="grid max-w-3xl items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 md:grid-cols-[1.2fr_1fr]">
      <svg viewBox="0 0 360 214" width="360" height="214" role="img" aria-label={copy.alt} className="h-auto w-full">
        <scene.Art />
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
