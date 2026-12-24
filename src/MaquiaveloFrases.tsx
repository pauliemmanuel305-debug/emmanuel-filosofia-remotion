import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

const AUDIO_VOZ = "maquiavelo.mp3";

// ───────── Tiempos (30 FPS) ─────────
const VOZ_FRAMES = 750;
const CIERRE_FRAMES = 90;
export const MAQUIAVELO_DURATION = 840; // VOZ_FRAMES + CIERRE_FRAMES

const T1_FROM = 0;
const T1_END = 262;
const T2_END = 510;
const T3_END = VOZ_FRAMES; // 750

// ───────── Paleta / tipografía ─────────
const PAPER = "#f2e8d0";
const INK = "#1d1a17";
const INK_LIGHT = "#9a8f7c";
const ACCENT = "#9c2f1f";
const SERIF = 'Georgia, "Times New Roman", serif';
const HAND = '"Segoe Script", "Bradley Hand", "Comic Sans MS", cursive';

const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

// ───────── Papel de cuaderno con textura sutil ─────────
const Paper: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PAPER }}>
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={4} />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.17  0.9 0 0 0 -0.35"
          />
        </filter>
        <filter id="stain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004" numOctaves={2} seed={11} />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.55  0 0 0 0 0.40  0 0 0 0 0.20  0.8 0 0 0 -0.32"
          />
        </filter>
        <radialGradient id="vig" cx="50%" cy="50%" r="75%">
          <stop offset="60%" stopColor="rgba(80,55,25,0)" />
          <stop offset="100%" stopColor="rgba(80,55,25,0.28)" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} filter="url(#stain)" opacity={0.45} />
      <rect width={1080} height={1920} filter="url(#grain)" opacity={0.5} />
      {Array.from({ length: 28 }).map((_, i) => (
        <line
          key={i}
          x1={0}
          x2={1080}
          y1={140 + i * 64}
          y2={140 + i * 64}
          stroke="rgba(120,100,70,0.12)"
          strokeWidth={2}
        />
      ))}
      <line x1={96} x2={96} y1={0} y2={1920} stroke="rgba(156,47,31,0.18)" strokeWidth={3} />
      <rect width={1080} height={1920} fill="url(#vig)" />
    </svg>
  </AbsoluteFill>
);

// ───────── Filtro de tinta (trazo orgánico) ─────────
const InkDefs: React.FC = () => (
  <defs>
    <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="turbulence" baseFrequency="0.018" numOctaves={2} seed={7} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={7} />
    </filter>
  </defs>
);

// ───────── Subtítulo sincronizado palabra por palabra ─────────
const Caption: React.FC<{
  text: string;
  start: number;
  end: number;
  keywords: string[];
}> = ({ text, start, end, keywords }) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  const weights = words.map((w) => w.length + 3);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: 1330,
        textAlign: "center",
        fontFamily: SERIF,
        fontSize: 62,
        lineHeight: 1.28,
        color: INK,
        fontWeight: 700,
      }}
    >
      {words.map((w, i) => {
        const t = start + (acc / total) * (end - start);
        acc += weights[i];
        const op = interpolate(f, [t, t + 6], [0, 1], CLAMP);
        const ty = interpolate(f, [t, t + 8], [14, 0], {
          ...CLAMP,
          easing: Easing.out(Easing.cubic),
        });
        const key = keywords.includes(w.toLowerCase().replace(/[.,;:]/g, ""));
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: "inline-block",
                opacity: op,
                transform: `translateY(${ty}px)`,
                color: key ? ACCENT : INK,
              }}
            >
              {w}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ───────── Fundido de escena (sin alterar los límites de frames) ─────────
const SceneFade: React.FC<{
  duration: number;
  fadeIn: boolean;
  children: React.ReactNode;
}> = ({ duration, fadeIn, children }) => {
  const f = useCurrentFrame();
  const a = fadeIn ? interpolate(f, [0, 10], [0, 1], CLAMP) : 1;
  const b = interpolate(f, [duration - 6, duration], [1, 0], CLAMP);
  return <AbsoluteFill style={{ opacity: Math.min(a, b) }}>{children}</AbsoluteFill>;
};

// ═════════════════ TRAMO 1: máscara vs núcleo ═════════════════
const MASK_D =
  "M-150,-210 C-60,-260 60,-260 150,-210 C190,-100 170,60 100,170 C60,230 -60,230 -100,170 C-170,60 -190,-100 -150,-210Z";
const CORE_D =
  "M0,-170 C110,-190 190,-100 170,10 C150,130 40,190 -60,165 C-170,140 -195,20 -150,-80 C-120,-140 -60,-165 0,-170Z";

const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const coreIn = interpolate(f, [0, 24], [0.85, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const pulse = 1 + 0.025 * Math.sin(f / 9);
  const maskDraw = interpolate(f, [0, 36], [0, 1], CLAMP);
  const sep = interpolate(f, [70, 170], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const ring1 = interpolate(f, [100, 160], [0, 1], CLAMP);
  const ring2 = interpolate(f, [130, 200], [0, 1], CLAMP);
  const ember = interpolate(f, [110, 150], [0, 1], CLAMP);
  const lblMask = interpolate(f, [110, 135], [0, 1], CLAMP);
  const lblCore = interpolate(f, [170, 195], [0, 1], CLAMP);

  const stroke = (p: number) => ({
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: 1 - p,
  });

  return (
    <SceneFade duration={T1_END - T1_FROM} fadeIn={false}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <InkDefs />
        <g filter="url(#ink)">
          {/* núcleo denso */}
          <g transform={`translate(540 740) scale(${coreIn * pulse})`}>
            <path d={CORE_D} fill={INK} opacity={0.92} />
            <circle r={26 * ember} fill={ACCENT} />
          </g>
          <ellipse cx={540} cy={740} rx={235} ry={225} fill="none" stroke={INK} strokeWidth={5}
            {...stroke(ring1)} />
          <ellipse cx={540} cy={740} rx={285} ry={270} fill="none" stroke={INK} strokeWidth={3}
            opacity={0.7} {...stroke(ring2)} />

          {/* máscara exterior en tinta clara */}
          <g
            transform={`translate(${540 - 290 * sep} ${740 - 330 * sep}) rotate(${-16 * sep}) scale(${
              1.15 - 0.2 * sep
            })`}
            opacity={1 - 0.15 * sep}
          >
            <path d={MASK_D} fill="rgba(154,143,124,0.22)" fillOpacity={maskDraw} />
            <path d={MASK_D} fill="none" stroke={INK_LIGHT} strokeWidth={7} {...stroke(maskDraw)} />
            <path d="M-100,-60 Q-60,-90 -20,-60 Q-60,-42 -100,-60Z" fill="none" stroke={INK_LIGHT} strokeWidth={6} {...stroke(maskDraw)} />
            <path d="M20,-60 Q60,-90 100,-60 Q60,-42 20,-60Z" fill="none" stroke={INK_LIGHT} strokeWidth={6} {...stroke(maskDraw)} />
            <path d="M-50,110 Q0,135 50,110" fill="none" stroke={INK_LIGHT} strokeWidth={6} {...stroke(maskDraw)} />
          </g>
        </g>

        <text x={230} y={710} textAnchor="middle" fontFamily={HAND} fontSize={44}
          fill={INK_LIGHT} opacity={lblMask}>
          lo que aparentas
        </text>
        <text x={540} y={1010} textAnchor="middle" fontFamily={HAND} fontSize={50}
          fill={ACCENT} opacity={lblCore}>
          lo que eres
        </text>
      </svg>
      <Caption
        text="Todos ven lo que aparentas, pero pocos sienten lo que realmente eres."
        start={8}
        end={240}
        keywords={["aparentas", "eres"]}
      />
    </SceneFade>
  );
};

// ═════════════════ TRAMO 2: balanza palabras vs hechos ═════════════════
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const CX = 540;
  const CY = 560;
  const L = 330;

  const angle = interpolate(f, [0, 70, 100, 140, 170, 215], [0, 0, 5, 9, 14, 14], {
    ...CLAMP,
    easing: Easing.inOut(Easing.quad),
  });
  const a = (angle * Math.PI) / 180;
  const lx = CX - L * Math.cos(a);
  const ly = CY - L * Math.sin(a);
  const rx = CX + L * Math.cos(a);
  const ry = CY + L * Math.sin(a);
  const DROP = 230;

  const words = ["prometo", "confía en mí", "mañana…"];
  const bricks = [80, 125, 165];

  const Pan: React.FC<{ x: number; y: number }> = ({ x, y }) => (
    <>
      <line x1={x} y1={y} x2={x - 120} y2={y + DROP} stroke={INK} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + 120} y2={y + DROP} stroke={INK} strokeWidth={3} />
      <path
        d={`M${x - 135},${y + DROP} Q${x},${y + DROP + 70} ${x + 135},${y + DROP}Z`}
        fill={INK}
        opacity={0.85}
      />
    </>
  );

  return (
    <SceneFade duration={T2_END - T1_END} fadeIn>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <InkDefs />
        <g filter="url(#ink)">
          {/* pilar y base */}
          <line x1={CX} y1={CY} x2={CX} y2={1130} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <path d="M400,1135 Q540,1090 680,1135" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
          {/* travesaño */}
          <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <circle cx={CX} cy={CY} r={20} fill={ACCENT} />
          <Pan x={lx} y={ly} />
          <Pan x={rx} y={ry} />
        </g>

        {/* promesas ligeras (plato izquierdo) */}
        {words.map((w, i) => {
          const op = interpolate(f, [i * 18, i * 18 + 20], [0, 0.85], CLAMP);
          const float = Math.sin((f + i * 20) / 14) * 6;
          return (
            <text key={w} x={lx} y={ly + DROP - 28 - i * 52 + float} textAnchor="middle"
              fontFamily={HAND} fontSize={36} fill={INK_LIGHT} opacity={op}>
              {w}
            </text>
          );
        })}

        {/* marcas de acción (plato derecho) */}
        {bricks.map((s, i) => {
          const p = interpolate(f, [s, s + 14], [0, 1], {
            ...CLAMP,
            easing: Easing.in(Easing.cubic),
          });
          const y = ry + DROP - 26 - i * 48 - (1 - p) * 220;
          return (
            <g key={i} opacity={p > 0 ? 1 : 0}>
              <g filter="url(#ink)">
                <rect x={rx - 55} y={y - 22} width={110} height={44} rx={6} fill={INK} />
              </g>
              <path d={`M${rx - 18},${y} l12,12 l24,-26`} fill="none" stroke={PAPER}
                strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })}

        <text x={lx} y={ly + DROP + 110} textAnchor="middle" fontFamily={HAND} fontSize={46}
          fill={INK_LIGHT} opacity={interpolate(f, [40, 65], [0, 1], CLAMP)}>
          palabras
        </text>
        <text x={rx} y={ry + DROP + 110} textAnchor="middle" fontFamily={HAND} fontSize={50}
          fill={ACCENT} opacity={interpolate(f, [150, 175], [0, 1], CLAMP)}>
          hechos
        </text>
      </svg>
      <Caption
        text="No basta con prometer carácter: los hechos definen el peso de tu palabra."
        start={8}
        end={228}
        keywords={["prometer", "hechos", "peso"]}
      />
    </SceneFade>
  );
};

// ═════════════════ TRAMO 3: sendero, clima y adaptación ═════════════════
const P = (t: number) => ({
  x: 540 + 250 * Math.sin(2 * Math.PI * 1.15 * t + 0.3),
  y: 1200 - 900 * t,
});
const tangent = (t: number) => {
  const a = P(Math.max(0, t - 0.002));
  const b = P(Math.min(1, t + 0.002));
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const m = Math.hypot(dx, dy) || 1;
  return { x: dx / m, y: dy / m };
};
const pathUpTo = (t: number) => {
  const n = Math.max(2, Math.round(t * 120));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const p = P((i / n) * t);
    d += `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)} `;
  }
  return d;
};

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [24, 200], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });

  // pieza adaptable: sigue el sendero y gira con él
  const ta = 0.06 + 0.94 * p;
  const pa = P(ta);
  const tn = P(Math.min(1, ta + 0.003));
  const ang = (Math.atan2(tn.y - pa.y, tn.x - pa.x) * 180) / Math.PI;

  // pieza rígida: sigue hasta t=0.3 y sigue recto, sin girar
  const tr = Math.min(p, 0.3);
  const base = P(tr);
  const T = tangent(0.3);
  const extra = p > 0.3 ? Math.min((p - 0.3) * 400, 90) : 0;
  const rig = { x: base.x + T.x * extra, y: base.y + T.y * extra };
  const N = { x: -T.y, y: T.x };
  const wall = { x: rig.x + T.x * 70, y: rig.y + T.y * 70 };
  const wallOp = interpolate(f, [100, 125], [0, 1], CLAMP);
  const tilt = interpolate(extra, [0, 90], [0, 9], CLAMP);

  const z1 = interpolate(f, [0, 30], [0, 1], CLAMP) * interpolate(f, [90, 130], [1, 0.35], CLAMP);
  const z2 = interpolate(f, [70, 100], [0, 1], CLAMP);
  const z3 = interpolate(f, [120, 150], [0, 1], CLAMP);

  return (
    <SceneFade duration={T3_END - T2_END} fadeIn>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <InkDefs />
        <g filter="url(#ink)">
          {/* zona 1: sol y pasto */}
          <g opacity={z1} stroke="#b07a1f" strokeWidth={6} strokeLinecap="round" fill="none">
            <circle cx={180} cy={1120} r={46} />
            {Array.from({ length: 8 }).map((_, i) => {
              const r = (i * Math.PI) / 4;
              return (
                <line key={i} x1={180 + Math.cos(r) * 66} y1={1120 + Math.sin(r) * 66}
                  x2={180 + Math.cos(r) * 90} y2={1120 + Math.sin(r) * 90} />
              );
            })}
          </g>
          {/* zona 2: nube y lluvia */}
          <g opacity={z2} stroke={INK_LIGHT} strokeWidth={6} strokeLinecap="round" fill="none">
            <path d="M770,790 q-10,-50 40,-50 q20,-50 80,-20 q60,-10 55,45 q40,5 20,35 h-210 q-15,-5 15,-10z" />
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={i} x1={790 + i * 40} y1={850} x2={775 + i * 40} y2={905} />
            ))}
          </g>
          {/* zona 3: montañas y nieve */}
          <g opacity={z3} stroke={INK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M700,640 L790,500 L870,600 L950,520 L1020,640" />
            <path d="M765,540 l25,-40 l25,40" stroke={INK_LIGHT} />
            <path d="M925,562 l25,-42 l22,32" stroke={INK_LIGHT} />
          </g>
          <g opacity={z3} stroke={INK_LIGHT} strokeWidth={4} strokeLinecap="round">
            {[[150, 520], [260, 470], [90, 600], [340, 560], [210, 640]].map(([x, y], i) => (
              <g key={i}>
                <line x1={x - 10} y1={y} x2={x + 10} y2={y} />
                <line x1={x} y1={y - 10} x2={x} y2={y + 10} />
              </g>
            ))}
          </g>

          {/* sendero: ruta completa tenue + tramo recorrido grueso */}
          <path d={pathUpTo(1)} fill="none" stroke={INK_LIGHT} strokeWidth={4}
            strokeDasharray="2 18" strokeLinecap="round" opacity={0.7} />
          <path d={pathUpTo(Math.max(0.01, ta))} fill="none" stroke={INK_LIGHT} strokeWidth={30}
            strokeLinecap="round" strokeLinejoin="round" opacity={0.4} />
          <path d={pathUpTo(Math.max(0.01, ta))} fill="none" stroke={INK} strokeWidth={4}
            strokeDasharray="14 14" strokeLinecap="round" />

          {/* muro: la pieza rígida se frena */}
          <g opacity={wallOp} stroke={ACCENT} strokeWidth={8} strokeLinecap="round">
            <line x1={wall.x - N.x * 70} y1={wall.y - N.y * 70} x2={wall.x + N.x * 70} y2={wall.y + N.y * 70} />
            {[-40, 0, 40].map((o) => (
              <line key={o} x1={wall.x + N.x * o} y1={wall.y + N.y * o}
                x2={wall.x + N.x * o + T.x * 34} y2={wall.y + N.y * o + T.y * 34} strokeWidth={5} />
            ))}
          </g>

          {/* pieza rígida */}
          <g transform={`translate(${rig.x} ${rig.y}) rotate(${tilt})`}>
            <rect x={-42} y={-42} width={84} height={84} rx={6} fill={INK} />
          </g>

          {/* pieza adaptable */}
          <g transform={`translate(${pa.x} ${pa.y}) rotate(${ang})`}>
            <path d="M30,0 L-20,-18 L-10,0 L-20,18Z" fill={ACCENT} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          </g>
        </g>

        <text x={540} y={945} textAnchor="end" fontFamily={HAND} fontSize={40} fill={INK}
          opacity={interpolate(f, [110, 135], [0, 1], CLAMP)}>
          una sola forma
        </text>
        <text x={500} y={335} textAnchor="end" fontFamily={HAND} fontSize={46} fill={ACCENT}
          opacity={interpolate(f, [175, 200], [0, 1], CLAMP)}>
          se adapta
        </text>
      </svg>
      <Caption
        text="Cuando el entorno cambia, quien se aferra a una sola forma queda atrapado; adaptarse es supervivencia."
        start={8}
        end={222}
        keywords={["cambia", "atrapado", "adaptarse", "supervivencia"]}
      />
    </SceneFade>
  );
};

// ═════════════════ CIERRE (750–840) ═════════════════
const ClosingBrand: React.FC = () => {
  const f = useCurrentFrame();
  const topOp = interpolate(f, [0, 20], [0, 1], CLAMP);
  const topY = interpolate(f, [0, 20], [24, 0], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  const divW = interpolate(f, [14, 40], [0, 560], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  const NAME = "Emmanuel con su filosofía";

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 54,
            fontWeight: 700,
            color: INK,
            opacity: topOp,
            transform: `translateY(${topY}px)`,
            textAlign: "center",
            paddingLeft: 60,
            paddingRight: 60,
          }}
        >
          Reflexiona y crece cada día 🌱
        </div>
        <div style={{ width: divW, height: 3, backgroundColor: ACCENT, opacity: 0.7, margin: "44px 0" }} />
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 46,
            color: INK,
            paddingLeft: 60,
            paddingRight: 60,
            whiteSpace: "nowrap",
            textAlign: "center",
          }}
        >
          {NAME.split("").map((ch, i) => {
            const start = 10 + i; // 25 letras → completo hacia el frame local ~40 (abs. ~790 < 795)
            const op = interpolate(f, [start, start + 4], [0, 1], CLAMP);
            return (
              <span key={i} style={{ opacity: op }}>
                {ch === " " ? "\u00A0" : ch}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ═════════════════ COMPOSICIÓN ═════════════════
export const MaquiaveloFrases: React.FC = () => (
  <AbsoluteFill>
    <Paper />
    {/* Audio completo, sin corte prematuro */}
    <Audio src={staticFile("maquiavelo.mp3")} />

    {/* Escenas contiguas: 0–262, 262–510, 510–750, cierre 750–840 */}
    <Sequence from={T1_FROM} durationInFrames={T1_END - T1_FROM}>
      <Scene1 />
    </Sequence>
    <Sequence from={T1_END} durationInFrames={T2_END - T1_END}>
      <Scene2 />
    </Sequence>
    <Sequence from={T2_END} durationInFrames={T3_END - T2_END}>
      <Scene3 />
    </Sequence>
    <Sequence from={VOZ_FRAMES} durationInFrames={CIERRE_FRAMES}>
      <ClosingBrand />
    </Sequence>
  </AbsoluteFill>
);