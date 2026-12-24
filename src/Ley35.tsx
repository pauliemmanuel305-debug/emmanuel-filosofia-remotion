import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* ------------------------------------------------------------------ */
/*  CONSTANTES DE TIEMPO (30 FPS)                                      */
/* ------------------------------------------------------------------ */
const AUDIO_VOZ = "ley35.mp3";
const VOZ_FRAMES = 780; // 26 s * 30 fps
const CIERRE_FRAMES = 90; // 3 s
export const LEY35_DURATION = 870; // VOZ_FRAMES + CIERRE_FRAMES

// Escenas contiguas: 0-218 | 218-437 | 437-624 | 624-780
const T1 = { from: 0, dur: 218 };
const T2 = { from: 218, dur: 219 };
const T3 = { from: 437, dur: 187 };
const T4 = { from: 624, dur: 156 };

/* ------------------------------------------------------------------ */
/*  SISTEMA VISUAL                                                     */
/* ------------------------------------------------------------------ */
const C = {
  paper: "#E4E8E3",
  paperDeep: "#D5DBD5",
  ink: "#17212A",
  night: "#121A22",
  slate: "#5A6A75",
  brass: "#C0882F",
  brassSoft: "#E6B863",
  moss: "#4E7058",
  door: "#26323D",
};
const SERIF = "Georgia, 'Times New Roman', serif";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
const easeInOut = Easing.inOut(Easing.cubic);

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Phrase = { from: number; text: string };

/* ------------------------------------------------------------------ */
/*  PIEZAS COMUNES                                                     */
/* ------------------------------------------------------------------ */
const Grain: React.FC<{ id: string; dark?: boolean }> = ({ id, dark }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      opacity: dark ? 0.07 : 0.09,
      mixBlendMode: dark ? "screen" : "multiply",
    }}
  >
    <svg width="100%" height="100%">
      <filter id={id}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves={2}
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  </AbsoluteFill>
);

const Caption: React.FC<{ phrases: Phrase[]; color: string }> = ({
  phrases,
  color,
}) => {
  const f = useCurrentFrame();
  let idx = 0;
  phrases.forEach((p, i) => {
    if (f >= p.from) idx = i;
  });
  const p = phrases[idx];
  const local = f - p.from;
  const opacity = interpolate(local, [0, 10], [0, 1], clamp);
  const y = interpolate(local, [0, 14], [16, 0], { ...clamp, easing: easeOut });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 250,
        padding: "0 90px",
        textAlign: "center",
        fontFamily: SERIF,
        fontSize: 62,
        lineHeight: 1.2,
        color,
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      {p.text}
    </div>
  );
};

const Scene: React.FC<{
  bg: string;
  dur: number;
  dark?: boolean;
  grainId: string;
  phrases: Phrase[];
  captionColor: string;
  children: React.ReactNode;
}> = ({ bg, dur, dark, grainId, phrases, captionColor, children }) => {
  const f = useCurrentFrame();
  const fade = interpolate(f, [0, 10], [0, 1], clamp);
  const zoom = interpolate(f, [0, dur], [1, 1.05], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: bg, opacity: fade }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        {children}
      </AbsoluteFill>
      <Grain id={grainId} dark={dark} />
      <Caption phrases={phrases} color={captionColor} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  TRAMO 1 (0-218): BALANZA — razón vs. momento                       */
/*  "No basta con tener razón; importa el momento en que hablas..."    */
/* ------------------------------------------------------------------ */
const Tramo1: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cx = 540;
  const cy = 700;
  const L = 340;
  const drop = 330;

  // 1) cae el bloque "razón" a la izquierda  2) cae el reloj "momento" a la derecha
  const lean = interpolate(f, [24, 50], [0, -0.1], {
    ...clamp,
    easing: easeInOut,
  });
  const settle = spring({
    frame: Math.max(0, f - 92),
    fps,
    config: { damping: 10, stiffness: 70 },
  });
  const a = lean + 0.32 * settle + 0.005 * Math.sin(f / 12);

  const ex = L * Math.cos(a);
  const ey = L * Math.sin(a);
  const left = { x: cx - ex, y: cy - ey };
  const right = { x: cx + ex, y: cy + ey };
  const leftPanY = left.y + drop;
  const rightPanY = right.y + drop;

  const blockDrop = interpolate(f, [0, 24], [-260, 0], {
    ...clamp,
    easing: Easing.in(Easing.quad),
  });
  const blockOp = interpolate(f, [0, 8], [0, 1], clamp);
  const clockDrop = interpolate(f, [70, 92], [-380, 0], {
    ...clamp,
    easing: Easing.in(Easing.quad),
  });
  const clockOp = interpolate(f, [70, 78], [0, 1], clamp);
  const labelOp = interpolate(f, [100, 120], [0, 1], clamp);

  const pan = (px: number, py: number) => (
    <g>
      <line x1={px} y1={py} x2={px - 130} y2={py + drop} stroke={C.slate} strokeWidth={3} />
      <line x1={px} y1={py} x2={px + 130} y2={py + drop} stroke={C.slate} strokeWidth={3} />
      <path
        d={`M ${px - 140} ${py + drop} Q ${px} ${py + drop + 84} ${px + 140} ${py + drop} Z`}
        fill={C.ink}
      />
      <line
        x1={px - 140}
        y1={py + drop}
        x2={px + 140}
        y2={py + drop}
        stroke={C.brass}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {/* sombra, base y poste */}
        <ellipse cx={cx} cy={1448} rx={260} ry={22} fill={C.ink} opacity={0.14} />
        <rect x={cx - 200} y={1410} width={400} height={34} rx={17} fill={C.ink} />
        <rect x={cx - 12} y={cy} width={24} height={710} rx={8} fill={C.ink} />

        {/* platillos */}
        {pan(left.x, left.y)}
        {pan(right.x, right.y)}

        {/* bloque "razón" */}
        <g transform={`translate(${left.x} ${leftPanY + blockDrop})`} opacity={blockOp}>
          <rect x={-100} y={-120} width={200} height={120} rx={10} fill={C.slate} />
          <rect x={-100} y={-120} width={200} height={14} rx={7} fill={C.paper} opacity={0.25} />
          <text
            x={0}
            y={-46}
            textAnchor="middle"
            fontFamily={SERIF}
            fontSize={46}
            fill={C.paper}
          >
            razón
          </text>
        </g>

        {/* reloj-peso "momento" */}
        <g transform={`translate(${right.x} ${rightPanY - 74 + clockDrop})`} opacity={clockOp}>
          <circle cx={0} cy={-90} r={10} fill="none" stroke={C.slate} strokeWidth={4} />
          <circle cx={0} cy={0} r={74} fill={C.ink} stroke={C.brass} strokeWidth={8} />
          {[0, 90, 180, 270].map((d) => (
            <line
              key={d}
              x1={0}
              y1={-62}
              x2={0}
              y2={-52}
              stroke={C.paper}
              strokeWidth={4}
              transform={`rotate(${d})`}
            />
          ))}
          <line x1={0} y1={0} x2={0} y2={-46} stroke={C.paper} strokeWidth={6} strokeLinecap="round" />
          <line x1={0} y1={0} x2={34} y2={0} stroke={C.brassSoft} strokeWidth={6} strokeLinecap="round" />
        </g>
        <text
          x={right.x}
          y={rightPanY + 150}
          textAnchor="middle"
          fontFamily={SERIF}
          fontStyle="italic"
          fontSize={38}
          fill={C.slate}
          opacity={labelOp}
        >
          el momento
        </text>

        {/* brazo y pivote */}
        <line
          x1={left.x}
          y1={left.y}
          x2={right.x}
          y2={right.y}
          stroke={C.ink}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <circle cx={left.x} cy={left.y} r={13} fill={C.brass} />
        <circle cx={right.x} cy={right.y} r={13} fill={C.brass} />
        <circle cx={cx} cy={cy} r={26} fill={C.brass} stroke={C.ink} strokeWidth={6} />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  TRAMO 2 (218-437): RELOJ — la aguja se alinea con la ventana       */
/*  "Ley 35: domina el arte de la oportunidad."                        */
/* ------------------------------------------------------------------ */
const Tramo2: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cx = 540;
  const cy = 960;
  const R = 330;

  const sweep = interpolate(f, [0, 140], [-150, 14], {
    ...clamp,
    easing: Easing.inOut(Easing.quad),
  });
  const sp = spring({
    frame: Math.max(0, f - 140),
    fps,
    config: { damping: 8, stiffness: 80 },
  });
  const ang = f < 140 ? sweep : 14 - 14 * sp;

  const pt = (r: number, deg: number) => ({
    x: cx + r * Math.sin((deg * Math.PI) / 180),
    y: cy - r * Math.cos((deg * Math.PI) / 180),
  });
  const w1 = pt(290, -16);
  const w2 = pt(290, 16);
  const glow = interpolate(f, [148, 175], [0, 1], clamp);
  const pulse = interpolate(f, [150, 190], [0, 1], { ...clamp, easing: easeOut });
  const titleOp = interpolate(f, [0, 24], [0, 1], clamp);
  const titleY = interpolate(f, [0, 28], [24, 0], { ...clamp, easing: easeOut });
  const labelOp = interpolate(f, [170, 192], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 220,
          width: "100%",
          textAlign: "center",
          fontFamily: SERIF,
          fontSize: 170,
          letterSpacing: -2,
          color: C.ink,
          opacity: titleOp,
          transform: `translateY(${titleY}px)`,
        }}
      >
        Ley 35
      </div>

      <div
        style={{
          position: "absolute",
          top: 478,
          width: "100%",
          textAlign: "center",
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 46,
          color: C.moss,
          opacity: labelOp,
        }}
      >
        el momento justo
      </div>

      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {/* pulso al encajar */}
        <circle
          cx={cx}
          cy={cy}
          r={R + 10 + 90 * pulse}
          fill="none"
          stroke={C.brass}
          strokeWidth={6 * (1 - pulse)}
          opacity={1 - pulse}
        />
        {/* esfera */}
        <circle cx={cx} cy={cy} r={R} fill="#EEF1EC" stroke={C.ink} strokeWidth={10} />
        {/* marcas */}
        {Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0;
          const p1 = pt(major ? 216 : 232, i * 6);
          const p2 = pt(246, i * 6);
          return (
            <line
              key={i}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={C.slate}
              strokeWidth={major ? 6 : 3}
              strokeLinecap="round"
            />
          );
        })}
        {/* ventana del momento justo */}
        <path
          d={`M ${w1.x} ${w1.y} A 290 290 0 0 1 ${w2.x} ${w2.y}`}
          fill="none"
          stroke={C.brass}
          strokeWidth={44}
          strokeLinecap="butt"
          opacity={0.22 + 0.78 * glow}
        />
        {[-16, 16].map((d) => {
          const p1 = pt(256, d);
          const p2 = pt(324, d);
          return (
            <line
              key={d}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={C.ink}
              strokeWidth={6}
              strokeLinecap="round"
            />
          );
        })}
        {/* aguja */}
        <g transform={`rotate(${ang} ${cx} ${cy})`}>
          <line x1={cx} y1={cy + 60} x2={cx} y2={cy - 305} stroke={C.ink} strokeWidth={12} strokeLinecap="round" />
          <circle cx={cx} cy={cy - 305} r={10} fill={C.brassSoft} />
        </g>
        <circle cx={cx} cy={cy} r={22} fill={C.brass} stroke={C.ink} strokeWidth={6} />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  TRAMO 3 (437-624): CHISPA contra puerta cerrada                    */
/*  "Forzar una conversación agotada o lanzar una idea antes de        */
/*   tiempo quema tu peso."                                            */
/* ------------------------------------------------------------------ */
const PARTICLES = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 18 }, (_, i) => ({
    ang: (i / 18) * Math.PI * 2 + r() * 0.3 - 0.15,
    speed: 5 + r() * 9,
    life: 28 + r() * 26,
    size: 4 + r() * 7,
  }));
})();

const Tramo3: React.FC = () => {
  const f = useCurrentFrame();

  const S = { x: -60, y: 1500 };
  const I = { x: 520, y: 780 };

  const t = interpolate(f, [30, 90], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const pos = (tt: number) => ({
    x: S.x + (I.x - S.x) * tt,
    y: S.y + (I.y - S.y) * tt - 150 * Math.sin(Math.PI * tt),
  });
  const p = pos(t);

  const sparkOp = interpolate(f, [24, 34], [0, 1], clamp);
  const r = f < 90 ? 12 + 26 * t : interpolate(f, [90, 150], [38, 0], { ...clamp, easing: easeOut });
  const coreColor = interpolateColors(f, [90, 150], [C.brassSoft, "#59606A"]);
  const glowOp = interpolate(f, [90, 140], [0.9, 0], clamp);
  const trailOp = interpolate(f, [88, 96], [1, 0], clamp);
  const tagOp = interpolate(f, [34, 44, 84, 92], [0, 1, 1, 0], clamp);

  const flashR = interpolate(f, [90, 108], [10, 190], { ...clamp, easing: easeOut });
  const flashOp = interpolate(f, [90, 108], [0.85, 0], clamp);

  const shake = f >= 90 ? Math.sin((f - 90) * 2.4) * 9 * Math.exp(-(f - 90) / 9) : 0;
  const burnOp = interpolate(f, [100, 150], [0, 0.8], clamp);
  const doorOp = interpolate(f, [0, 10], [0, 1], clamp);

  const tagIn = interpolate(f, [10, 28], [0, 1], clamp);
  const tagSwing = 3 * Math.sin(f / 10) + (f >= 90 ? 14 * Math.exp(-(f - 90) / 14) * Math.sin((f - 90) / 3) : 0);

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="glow3">
            <stop offset="0%" stopColor={C.brassSoft} stopOpacity={1} />
            <stop offset="100%" stopColor={C.brass} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="burn3">
            <stop offset="0%" stopColor="#05080B" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#05080B" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* marco y piso */}
        <g opacity={doorOp}>
          <ellipse cx={540} cy={1215} rx={330} ry={18} fill="#000" opacity={0.35} />
          <rect x={300} y={400} width={480} height={800} fill="#1B2630" stroke={C.slate} strokeWidth={4} opacity={0.9} />
        </g>

        {/* puerta (vibra al impacto) */}
        <g transform={`translate(${shake} 0)`} opacity={doorOp}>
          <rect x={320} y={420} width={440} height={760} fill={C.door} />
          {[
            [350, 450, 170, 300],
            [560, 450, 170, 300],
            [350, 790, 170, 360],
            [560, 790, 170, 360],
          ].map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} fill="#222E39" stroke="#3A4A58" strokeWidth={4} />
          ))}
          <rect x={320} y={1176} width={440} height={4} fill={C.brassSoft} opacity={0.5} />
          <circle cx={I.x} cy={I.y} r={70} fill="url(#burn3)" opacity={burnOp} />
          {/* manija y cartel "aún no" */}
          <circle cx={710} cy={820} r={14} fill={C.brass} />
          <g opacity={tagIn} transform={`rotate(${tagSwing} 710 836)`}>
            <line x1={710} y1={836} x2={710} y2={880} stroke={C.slate} strokeWidth={3} />
            <rect x={640} y={880} width={140} height={58} rx={6} fill={C.paper} />
            <text
              x={710}
              y={919}
              textAnchor="middle"
              fontFamily={SERIF}
              fontStyle="italic"
              fontSize={32}
              fill={C.ink}
            >
              aún no
            </text>
          </g>
        </g>

        {/* estela */}
        {Array.from({ length: 10 }, (_, k) => {
          const q = pos(Math.max(0, t - (k + 1) * 0.035));
          const kr = (12 + 26 * t) * (1 - (k + 1) / 11);
          return (
            <circle
              key={k}
              cx={q.x}
              cy={q.y}
              r={kr}
              fill={C.brassSoft}
              opacity={(1 - (k + 1) / 11) * 0.55 * sparkOp * trailOp}
            />
          );
        })}

        {/* flash de impacto */}
        <circle cx={I.x} cy={I.y} r={flashR} fill="url(#glow3)" opacity={flashOp} />

        {/* chispa */}
        <g opacity={sparkOp} transform={`translate(${f < 90 ? p.x : I.x} ${f < 90 ? p.y : I.y})`}>
          <circle r={r * 3} fill="url(#glow3)" opacity={glowOp} />
          <g transform={`rotate(${f * 14})`}>
            <line x1={-r * 2.4} y1={0} x2={r * 2.4} y2={0} stroke={coreColor} strokeWidth={3} opacity={0.8} />
            <line x1={0} y1={-r * 2.4} x2={0} y2={r * 2.4} stroke={coreColor} strokeWidth={3} opacity={0.8} />
          </g>
          <circle r={r} fill={coreColor} />
        </g>

        {/* etiqueta "tu idea" */}
        <text
          x={p.x + 40}
          y={p.y - 56}
          fontFamily={SERIF}
          fontStyle="italic"
          fontSize={38}
          fill={C.brassSoft}
          opacity={tagOp}
        >
          tu idea
        </text>

        {/* partículas */}
        {PARTICLES.map((q, i) => {
          const dt = f - 90;
          if (dt < 0 || dt > q.life) return null;
          const x = I.x + Math.cos(q.ang) * q.speed * dt * 0.55;
          const y = I.y + Math.sin(q.ang) * q.speed * dt * 0.55 + 0.17 * dt * dt;
          const k = 1 - dt / q.life;
          return <circle key={i} cx={x} cy={y} r={q.size * k} fill={i % 2 ? C.brassSoft : C.brass} opacity={k} />;
        })}

        {/* humo */}
        {[0, 1, 2].map((k) => {
          const sf = f - 105 - k * 14;
          if (sf <= 0) return null;
          return (
            <circle
              key={k}
              cx={I.x + Math.sin(sf / 9 + k * 2) * 16 + (k - 1) * 14}
              cy={I.y - sf * 2.2}
              r={14 + sf * 0.45}
              fill="#9AA3AB"
              opacity={interpolate(sf, [0, 15, 70], [0, 0.28, 0], clamp)}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  TRAMO 4 (624-780): MAPA / MIRADOR — se despeja el ruido            */
/*  "Esperar el instante exacto no es cobardía, es lectura del         */
/*   terreno."                                                         */
/* ------------------------------------------------------------------ */
const TARGET = { x: 600, y: 820 };

const RINGS = Array.from({ length: 10 }, (_, i) => {
  const r0 = 60 + i * 56;
  const pts: string[] = [];
  for (let k = 0; k <= 72; k++) {
    const th = (k / 72) * Math.PI * 2;
    const rr = r0 * (1 + 0.1 * Math.sin(3 * th + i) + 0.06 * Math.sin(5 * th - i * 0.7));
    pts.push(
      `${k === 0 ? "M" : "L"}${(TARGET.x + rr * Math.cos(th)).toFixed(1)} ${(
        TARGET.y +
        rr * 0.8 * Math.sin(th)
      ).toFixed(1)}`
    );
  }
  return pts.join(" ") + " Z";
});

const NOISE = (() => {
  const r = mulberry32(21);
  return Array.from({ length: 80 }, () => ({
    x: r() * 1080,
    y: 300 + r() * 1100,
    rot: r() * 360,
    seed: r() * Math.PI * 2,
    dot: r() < 0.3,
    s: 0.7 + r() * 0.9,
  }));
})();

const Tramo4: React.FC = () => {
  const f = useCurrentFrame();

  const noiseOp = interpolate(f, [8, 85], [0.9, 0], { ...clamp, easing: easeInOut });
  const fogOp = interpolate(f, [10, 90], [1, 0], clamp);
  const lockP = interpolate(f, [100, 130], [0, 1], clamp);

  const kf = [0, 28, 52, 76, 100];
  const vx = interpolate(f, kf, [200, 780, 360, 660, TARGET.x], {
    ...clamp,
    easing: Easing.inOut(Easing.sin),
  });
  const vy = interpolate(f, kf, [1250, 1020, 1180, 900, TARGET.y], {
    ...clamp,
    easing: Easing.inOut(Easing.sin),
  });
  const vr = interpolate(f, [100, 128], [170, 105], { ...clamp, easing: easeOut });
  const lensColor = interpolateColors(f, [100, 115], [C.ink, C.brass]);

  const routeP = interpolate(f, [100, 150], [0, 1], { ...clamp, easing: easeInOut });
  const flagP = interpolate(f, [104, 118], [0, 1], { ...clamp, easing: easeOut });
  const pulse = interpolate(f, [108, 140], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill>
      {/* mapa topográfico + ruido */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <path
          d="M -40 560 C 200 620, 120 820, 300 900 S 380 1180, 220 1340 S 120 1600, 260 1760"
          fill="none"
          stroke="#9FB2B8"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.55}
        />
        {RINGS.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={C.slate}
            strokeWidth={i % 3 === 0 ? 3.5 : 1.8}
            opacity={0.5}
          />
        ))}
        <path
          d="M 80 1420 C 300 1300, 260 1100, 460 1050 S 560 900, 600 836"
          pathLength={1}
          fill="none"
          stroke={C.brass}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray="1 1"
          strokeDashoffset={1 - routeP}
        />
        {NOISE.map((n, i) => {
          const dx = Math.sin(f * 0.8 + n.seed) * 8;
          const dy = Math.cos(f * 0.7 + n.seed) * 8;
          return (
            <g
              key={i}
              transform={`translate(${n.x + dx} ${n.y + dy}) rotate(${n.rot}) scale(${n.s})`}
              opacity={noiseOp}
            >
              {n.dot ? (
                <circle r={6} fill={C.ink} />
              ) : (
                <path d="M 0 0 l 10 -8 l 10 16 l 10 -16 l 10 8" fill="none" stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
              )}
            </g>
          );
        })}
      </svg>

      {/* niebla que se disipa */}
      {[
        { x: -200, y: 380, dir: 1 },
        { x: 380, y: 900, dir: -1 },
        { x: 0, y: 1300, dir: 1 },
      ].map((g, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: g.x,
            top: g.y,
            width: 900,
            height: 700,
            background:
              "radial-gradient(closest-side, rgba(238,241,236,0.95), rgba(238,241,236,0))",
            opacity: fogOp,
            transform: `translateX(${f * 2.5 * g.dir}px)`,
          }}
        />
      ))}

      {/* mirador: enfoque y objetivo */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <mask id="lensMask">
            <rect width={1080} height={1920} fill="white" />
            <circle cx={vx} cy={vy} r={vr} fill="black" />
          </mask>
        </defs>
        <rect width={1080} height={1920} fill={C.ink} opacity={0.3 * lockP} mask="url(#lensMask)" />

        {/* bandera en el objetivo */}
        <g transform={`translate(${TARGET.x} ${TARGET.y}) scale(${flagP})`}>
          <circle r={9} fill={C.brass} />
          <line x1={0} y1={0} x2={0} y2={-70} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
          <path d="M 0 -70 L 46 -54 L 0 -38 Z" fill={C.brass} />
        </g>
        <circle
          cx={TARGET.x}
          cy={TARGET.y}
          r={20 + 110 * pulse}
          fill="none"
          stroke={C.brass}
          strokeWidth={5 * (1 - pulse)}
          opacity={(1 - pulse) * flagP}
        />

        {/* lente */}
        <circle cx={vx} cy={vy} r={vr} fill="none" stroke={lensColor} strokeWidth={6} />
        {[0, 90, 180, 270].map((d) => (
          <line
            key={d}
            x1={vx}
            y1={vy - vr + 4}
            x2={vx}
            y2={vy - vr + 34}
            stroke={lensColor}
            strokeWidth={6}
            strokeLinecap="round"
            transform={`rotate(${d} ${vx} ${vy})`}
          />
        ))}
        <line x1={vx - 14} y1={vy} x2={vx + 14} y2={vy} stroke={lensColor} strokeWidth={3} />
        <line x1={vx} y1={vy - 14} x2={vx} y2={vy + 14} stroke={lensColor} strokeWidth={3} />
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  CIERRE (780-870): ClosingBrand                                     */
/* ------------------------------------------------------------------ */
const BRAND = "Emmanuel con su filosofía"; // 25 caracteres

const ClosingBrand: React.FC = () => {
  const f = useCurrentFrame();

  const topOp = interpolate(f, [0, 22], [0, 1], clamp);
  const topY = interpolate(f, [0, 26], [24, 0], { ...clamp, easing: easeOut });
  const divider = interpolate(f, [12, 34], [0, 1], { ...clamp, easing: easeOut });
  const bgFade = interpolate(f, [0, 10], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, opacity: bgFade }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 46%, rgba(78,112,88,0.35), rgba(23,33,42,0) 60%)",
        }}
      />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          gap: 56,
        }}
      >
        <div
          style={{
            fontFamily: `${SERIF}, "Apple Color Emoji", "Noto Color Emoji"`,
            fontSize: 56,
            color: C.paper,
            opacity: topOp,
            transform: `translateY(${topY}px)`,
            whiteSpace: "nowrap",
            paddingLeft: 60,
            paddingRight: 60,
          }}
        >
          Reflexiona y crece cada día 🌱
        </div>

        <div
          style={{
            width: 260,
            height: 2,
            backgroundColor: C.brass,
            transform: `scaleX(${divider})`,
            opacity: 0.85,
          }}
        />

        <div
          style={{
            fontFamily: SERIF,
            fontSize: 46,
            color: C.brassSoft,
            whiteSpace: "nowrap",
            paddingLeft: 60,
            paddingRight: 60,
            textAlign: "center",
          }}
        >
          {BRAND.split("").map((ch, i) => {
            // letra por letra: empieza en frame local 14, 1 frame por letra,
            // la última queda completa en el local 42 (global 822 < 825)
            const start = 14 + i;
            const o = interpolate(f, [start, start + 4], [0, 1], clamp);
            return (
              <span key={i} style={{ display: "inline-block", opacity: o }}>
                {ch === " " ? "\u00A0" : ch}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/*  COMPOSICIÓN                                                        */
/* ------------------------------------------------------------------ */
export const Ley35: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      {/* La voz va en la raíz: suena completa, sin cortes por Sequence */}
      <Audio src={staticFile("lucucion.mp3")} />

      <Sequence from={T1.from} durationInFrames={T1.dur}>
        <Scene
          bg={C.paper}
          dur={T1.dur}
          grainId="grain1"
          captionColor={C.ink}
          phrases={[
            { from: 0, text: "No basta con tener razón;" },
            { from: 98, text: "importa el momento en que hablas o actúas." },
          ]}
        >
          <Tramo1 />
        </Scene>
      </Sequence>

      <Sequence from={T2.from} durationInFrames={T2.dur}>
        <Scene
          bg={C.paperDeep}
          dur={T2.dur}
          grainId="grain2"
          captionColor={C.ink}
          phrases={[{ from: 30, text: "Domina el arte de la oportunidad." }]}
        >
          <Tramo2 />
        </Scene>
      </Sequence>

      <Sequence from={T3.from} durationInFrames={T3.dur}>
        <Scene
          bg={C.night}
          dur={T3.dur}
          dark
          grainId="grain3"
          captionColor={C.paper}
          phrases={[
            { from: 0, text: "Forzar una conversación agotada" },
            { from: 56, text: "o lanzar una idea antes de tiempo" },
            { from: 120, text: "quema tu peso." },
          ]}
        >
          <Tramo3 />
        </Scene>
      </Sequence>

      <Sequence from={T4.from} durationInFrames={T4.dur}>
        <Scene
          bg={C.paper}
          dur={T4.dur}
          grainId="grain4"
          captionColor={C.ink}
          phrases={[
            { from: 0, text: "Esperar el instante exacto" },
            { from: 50, text: "no es cobardía," },
            { from: 95, text: "es lectura del terreno." },
          ]}
        >
          <Tramo4 />
        </Scene>
      </Sequence>

      <Sequence from={VOZ_FRAMES} durationInFrames={CIERRE_FRAMES}>
        <ClosingBrand />
      </Sequence>
    </AbsoluteFill>
  );
};
