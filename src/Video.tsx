import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import "./fonts";

/* =====================================================================
   CONFIGURACIÓN GENERAL
   ===================================================================== */

const FPS = 30;
const W = 1920;
const H = 1080;

const VOICE_SECONDS = 159; // locucion.mp3 = 2:39
const CLOSING_SECONDS = 3; // cierre "Emmanuel con su filosofía"
const T = 20; // frames de transición entre escenas

export const VOICE_FRAMES = VOICE_SECONDS * FPS; // 4770
export const TOTAL_FRAMES = (VOICE_SECONDS + CLOSING_SECONDS) * FPS; // 4860

const SERIF = '"Playfair Display", Georgia, serif';

/* =====================================================================
   TIEMPOS DE LAS ESCENAS  (ajusta solo los "seconds"; deben sumar 159)
   ===================================================================== */

type Camera = "dollyIn" | "dollyOut" | "shake" | "still" | "truck" | "tiltDown" | "push";
type Decor =
  | "glow" | "dots" | "eyes" | "circle" | "fork" | "rays"
  | "dayline" | "flicker" | "candle" | "roots" | "sparks" | "bloom";
type TitleMode = "blur" | "scale" | "letters" | "words";
type PaletteName = "warm" | "cold" | "noise" | "amber" | "dawn" | "night" | "earth";

type SceneDef = {
  id: number;
  seconds: number;
  title: string;
  titleMode: TitleMode;
  titleY?: number;
  titleSize?: number;
  camera: Camera;
  decor: Decor;
  palette: PaletteName;
  flow: [number, number]; // px/s de las partículas [x, y]
  density: number; // cantidad de partículas
  orbit?: boolean;
  bokeh?: boolean;
};

const SCENES: SceneDef[] = [
  { id: 1, seconds: 12, title: "Dos formas de ser", titleMode: "blur", camera: "dollyIn", decor: "glow", palette: "warm", flow: [6, -14], density: 0.6 },
  { id: 2, seconds: 10, title: "Tres ideas simples", titleMode: "blur", camera: "truck", decor: "dots", palette: "warm", flow: [30, -6], density: 0.8 },
  { id: 3, seconds: 14, title: "Vivir para otros ojos", titleMode: "blur", camera: "shake", decor: "eyes", palette: "noise", flow: [-90, -30], density: 1.8 },
  { id: 4, seconds: 13, title: "Tener un centro", titleMode: "blur", camera: "still", decor: "circle", palette: "amber", flow: [4, -4], density: 0.9, orbit: true },
  { id: 5, seconds: 14, title: "¿Lo quiero yo?", titleMode: "letters", titleY: 110, camera: "push", decor: "fork", palette: "cold", flow: [8, -10], density: 0.7 },
  { id: 6, seconds: 13, title: "Disciplina silenciosa", titleMode: "blur", camera: "truck", decor: "rays", palette: "dawn", flow: [14, -10], density: 0.8 },
  { id: 7, seconds: 15, title: "Cumplirte a ti mismo", titleMode: "scale", camera: "truck", decor: "dayline", palette: "amber", flow: [0, -45], density: 1 },
  { id: 8, seconds: 12, title: "Aplausos prestados", titleMode: "blur", camera: "dollyIn", decor: "flicker", palette: "night", flow: [10, -8], density: 0.7 },
  { id: 9, seconds: 13, title: "Cuando nadie mira", titleMode: "blur", camera: "dollyIn", decor: "candle", palette: "night", flow: [3, -6], density: 0.35, bokeh: true },
  { id: 10, seconds: 15, title: "Raíces antes que ramas", titleMode: "blur", titleY: 110, camera: "tiltDown", decor: "roots", palette: "earth", flow: [260, -10], density: 1 },
  { id: 11, seconds: 15, title: "Una cosa. Hoy.", titleMode: "words", camera: "push", decor: "sparks", palette: "amber", flow: [0, -50], density: 1 },
  { id: 12, seconds: 13, title: "Sin nada que demostrar", titleMode: "blur", camera: "dollyOut", decor: "bloom", palette: "warm", flow: [5, -10], density: 0.7 },
];

const CLOSING: SceneDef = {
  id: 13,
  seconds: CLOSING_SECONDS,
  title: "Emmanuel con su filosofía",
  titleMode: "blur",
  titleY: 430,
  titleSize: 104,
  camera: "dollyOut",
  decor: "bloom",
  palette: "warm",
  flow: [4, -10],
  density: 0.6,
};

// Inicio de cada escena (frames), calculado a partir de los segundos.
const TIMELINE = (() => {
  let cursor = 0;
  return SCENES.map((s) => {
    const from = cursor;
    cursor += s.seconds * FPS;
    return { ...s, from };
  });
})();

const SUM_SECONDS = SCENES.reduce((a, s) => a + s.seconds, 0);
if (SUM_SECONDS !== VOICE_SECONDS) {
  console.warn(`Las escenas suman ${SUM_SECONDS}s y la locución dura ${VOICE_SECONDS}s.`);
}

/* =====================================================================
   PALETAS Y UTILIDADES
   ===================================================================== */

type Palette = { top: string; bottom: string; fogA: string; fogB: string; accent: string; glow: string };

const PAL: Record<PaletteName, Palette> = {
  warm: { top: "#0d0b0c", bottom: "#050406", fogA: "rgba(130,90,45,0.38)", fogB: "rgba(70,55,45,0.30)", accent: "#e6c38a", glow: "rgba(230,190,125,0.55)" },
  cold: { top: "#070b15", bottom: "#03050a", fogA: "rgba(50,85,140,0.36)", fogB: "rgba(30,42,75,0.36)", accent: "#a5b9dc", glow: "rgba(125,165,225,0.45)" },
  noise: { top: "#090c12", bottom: "#040509", fogA: "rgba(70,90,120,0.32)", fogB: "rgba(40,48,64,0.38)", accent: "#c3cde0", glow: "rgba(150,170,205,0.35)" },
  amber: { top: "#120d08", bottom: "#060403", fogA: "rgba(170,110,40,0.36)", fogB: "rgba(90,60,35,0.32)", accent: "#f0c27a", glow: "rgba(245,190,110,0.55)" },
  dawn: { top: "#0b1426", bottom: "#2a1f16", fogA: "rgba(210,150,70,0.34)", fogB: "rgba(60,80,120,0.34)", accent: "#ffd9a0", glow: "rgba(255,210,150,0.5)" },
  night: { top: "#040305", bottom: "#020103", fogA: "rgba(70,50,35,0.28)", fogB: "rgba(30,28,36,0.30)", accent: "#e8cfa0", glow: "rgba(240,190,110,0.5)" },
  earth: { top: "#0a0907", bottom: "#030302", fogA: "rgba(120,90,50,0.30)", fogB: "rgba(45,50,45,0.30)", accent: "#d6b072", glow: "rgba(214,176,114,0.45)" },
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = { ...clamp, easing: Easing.inOut(Easing.cubic) } as const;
const out = { ...clamp, easing: Easing.out(Easing.cubic) } as const;

const wrap = (v: number, min: number, max: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/* =====================================================================
   CÁMARA Y CAPAS CON PARALAJE
   ===================================================================== */

type Cam = { x: number; y: number; z: number };

const getCamera = (type: Camera, f: number, d: number): Cam => {
  const t = f / FPS;
  const dx = Math.sin(t * 0.35) * 10;
  const dy = Math.cos(t * 0.27) * 7;
  switch (type) {
    case "dollyIn":
      return { x: dx, y: dy, z: interpolate(f, [0, d], [0, 0.14], clamp) };
    case "dollyOut":
      return { x: dx, y: dy, z: interpolate(f, [0, d], [0.16, 0], clamp) };
    case "shake":
      return {
        x: Math.sin(f * 0.9) * 3 + Math.sin(f * 2.3) * 2.5,
        y: Math.cos(f * 1.1) * 3 + Math.sin(f * 3.1) * 2,
        z: 0.03,
      };
    case "truck":
      return { x: interpolate(f, [0, d], [-110, 110], clamp), y: dy, z: 0.03 };
    case "tiltDown":
      return { x: dx, y: interpolate(f, [0, d], [-130, 130], clamp), z: 0.04 };
    case "push":
      return { x: dx * 0.5, y: dy * 0.5, z: interpolate(f, [0, d], [0, 0.1], clamp) };
    default:
      return { x: dx, y: dy, z: 0.02 };
  }
};

const Layer: React.FC<React.PropsWithChildren<{ cam: Cam; depth: number }>> = ({
  cam,
  depth,
  children,
}) => (
  <AbsoluteFill
    style={{
      transform: `translate(${-cam.x * depth}px, ${-cam.y * depth}px) scale(${1 + cam.z * depth})`,
    }}
  >
    {children}
  </AbsoluteFill>
);

/* =====================================================================
   NIEBLA Y PARTÍCULAS
   ===================================================================== */

const Fog: React.FC<{ seed: number; f: number; pal: Palette; speed: number; opacity: number }> = ({
  seed,
  f,
  pal,
  speed,
  opacity,
}) => {
  const t = f / FPS;
  const blobs = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: random(`fx-${seed}-${i}`),
        y: random(`fy-${seed}-${i}`),
        size: 800 + random(`fs-${seed}-${i}`) * 700,
        v: (0.4 + random(`fv-${seed}-${i}`) * 0.8) * (random(`fd-${seed}-${i}`) > 0.5 ? 1 : -1),
        ph: random(`fp-${seed}-${i}`) * Math.PI * 2,
        a: i % 2 === 0,
      })),
    [seed]
  );
  return (
    <AbsoluteFill style={{ opacity }}>
      {blobs.map((b, i) => {
        const x = wrap(b.x * W + t * b.v * speed * 40, -b.size, W + b.size);
        const y = b.y * H + Math.sin(t * 0.2 + b.ph) * 45;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - b.size / 2,
              top: y - b.size / 2,
              width: b.size,
              height: b.size,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${b.a ? pal.fogA : pal.fogB} 0%, transparent 68%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

type ParticleProps = {
  seed: string;
  count: number;
  size: [number, number];
  vx: number;
  vy: number;
  alpha: number;
  blur: number;
  color: string;
  orbit?: boolean;
  f: number;
};

const Particles: React.FC<ParticleProps> = ({ seed, count, size, vx, vy, alpha, blur, color, orbit, f }) => {
  const t = f / FPS;
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: random(`${seed}-x-${i}`),
        y: random(`${seed}-y-${i}`),
        s: size[0] + random(`${seed}-s-${i}`) * (size[1] - size[0]),
        ph: random(`${seed}-p-${i}`) * Math.PI * 2,
        a: 0.4 + random(`${seed}-a-${i}`) * 0.6,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, count, size[0], size[1]]
  );
  const stretch = 1 + Math.min(Math.abs(vx) / 60, 6);
  return (
    <AbsoluteFill style={{ filter: blur > 0 ? `blur(${blur}px)` : undefined }}>
      {items.map((p, i) => {
        let x: number;
        let y: number;
        if (orbit) {
          const r = 180 + p.x * 620;
          const ang = p.ph + t * (0.35 - p.x * 0.25);
          x = 960 + Math.cos(ang) * r;
          y = 470 + Math.sin(ang) * r * 0.55;
        } else {
          x = wrap(p.x * W + vx * t + Math.sin(t * 0.6 + p.ph) * 14, -260, W + 260);
          y = wrap(p.y * H + vy * t + Math.cos(t * 0.5 + p.ph) * 10, -260, H + 260);
        }
        const tw = 0.65 + 0.35 * Math.sin(t * 1.2 + p.ph * 3);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: p.s * stretch,
              height: p.s,
              borderRadius: "50%",
              backgroundColor: color,
              boxShadow: `0 0 ${p.s * 3}px ${color}`,
              opacity: alpha * p.a * tw,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* =====================================================================
   DECORADOS POR ESCENA
   ===================================================================== */

type DP = { f: number; d: number; pal: Palette };

const GlowDot: React.FC<{ x: number; y: number; r: number; color: string; glow: string; opacity: number }> = ({
  x, y, r, color, glow, opacity,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      backgroundColor: color,
      boxShadow: `0 0 ${r * 4}px ${r * 1.4}px ${glow}`,
      opacity,
    }}
  />
);

const Halo: React.FC<{ x: number; y: number; r: number; color: string; opacity: number }> = ({
  x, y, r, color, opacity,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
      opacity,
    }}
  />
);

// 1 · Luz cálida que se expande
const GlowDecor: React.FC<DP> = ({ f, d, pal }) => (
  <Halo
    x={960}
    y={620}
    r={interpolate(f, [0, d], [140, 560], clamp)}
    color={pal.glow}
    opacity={interpolate(f, [10, 80], [0, 1], clamp)}
  />
);

// 2 · Tres puntos que se encienden
const Dots: React.FC<DP> = ({ f, d, pal }) => {
  const cues = [0.16, 0.4, 0.66].map((c) => c * d);
  return (
    <AbsoluteFill>
      {cues.map((c, i) => {
        const on = interpolate(f, [c, c + 18], [0, 1], out);
        return (
          <GlowDot
            key={i}
            x={960 + (i - 1) * 260}
            y={430}
            r={14 + on * 4}
            color={pal.accent}
            glow={pal.glow}
            opacity={0.15 + 0.85 * on}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// 3 · Ojos que parpadean a lo lejos
const EYES = Array.from({ length: 16 }, (_, i) => ({
  x: 120 + random(`ex-${i}`) * (W - 240),
  y: 100 + random(`ey-${i}`) * (H - 400),
  s: 0.6 + random(`es-${i}`) * 0.9,
  sp: 0.04 + random(`ev-${i}`) * 0.05,
  ph: random(`ep-${i}`) * 10,
}));

const Eyes: React.FC<{ f: number; pal: Palette }> = ({ f, pal }) => (
  <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
    {EYES.map((e, i) => {
      const o = Math.pow(Math.max(0, Math.sin(f * e.sp + e.ph)), 3) * 0.5;
      return (
        <g key={i} opacity={o} transform={`translate(${e.x} ${e.y}) scale(${e.s})`}>
          <ellipse rx={38} ry={15} fill="none" stroke={pal.accent} strokeWidth={2} />
          <circle r={6} fill={pal.accent} />
        </g>
      );
    })}
  </svg>
);

// 4 · Círculo de luz fijo (centro)
const Circle: React.FC<{ f: number; pal: Palette }> = ({ f, pal }) => {
  const t = f / FPS;
  const o = interpolate(f, [0, 40], [0, 1], clamp);
  const breathe = 1 + 0.03 * Math.sin(t * 0.8);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Halo x={960} y={470} r={360 * breathe} color={pal.glow} opacity={0.8} />
      <div
        style={{
          position: "absolute",
          left: 960 - 160,
          top: 470 - 160,
          width: 320,
          height: 320,
          borderRadius: "50%",
          border: `2px solid ${pal.accent}`,
          boxShadow: `0 0 50px ${pal.glow}, inset 0 0 60px ${pal.glow}`,
          transform: `scale(${breathe})`,
          opacity: 0.85,
        }}
      />
    </AbsoluteFill>
  );
};

// Líneas que se dibujan (bifurcación y raíces)
type PathDef = { d: string; from: number; to: number };
const DrawPaths: React.FC<{ paths: PathDef[]; f: number; pal: Palette; width: number }> = ({
  paths, f, pal, width,
}) => (
  <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
    {paths.map((p, i) => {
      const prog = interpolate(f, [p.from, p.to], [0, 1], inOut);
      return (
        <g key={i}>
          <path d={p.d} pathLength={1} fill="none" stroke={pal.glow} strokeWidth={width * 5} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - prog} opacity={0.45} />
          <path d={p.d} pathLength={1} fill="none" stroke={pal.accent} strokeWidth={width} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - prog} />
        </g>
      );
    })}
  </svg>
);

// 5 · Camino que se bifurca
const Fork: React.FC<{ f: number; pal: Palette }> = ({ f, pal }) => {
  const paths: PathDef[] = [
    { d: "M960 1040 L960 640", from: 10, to: 75 },
    { d: "M960 640 C960 520 780 460 640 300", from: 70, to: 170 },
    { d: "M960 640 C960 520 1140 460 1280 300", from: 70, to: 170 },
  ];
  const pulse = 0.6 + 0.4 * Math.sin(f * 0.1);
  return (
    <AbsoluteFill>
      <DrawPaths paths={paths} f={f} pal={pal} width={3} />
      <GlowDot x={960} y={640} r={9} color={pal.accent} glow={pal.glow} opacity={interpolate(f, [60, 90], [0, pulse], clamp)} />
    </AbsoluteFill>
  );
};

// 6 · Amanecer con rayos
const Rays: React.FC<DP> = ({ f, d, pal }) => {
  const t = f / FPS;
  const rise = interpolate(f, [0, d], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Halo x={1450} y={1060 - rise * 300} r={520} color={pal.glow} opacity={0.4 + rise * 0.6} />
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 120 + i * 320 + Math.sin(t * 0.3 + i) * 40,
            top: -400,
            width: 170,
            height: 2000,
            transform: "rotate(24deg)",
            background: `linear-gradient(90deg, transparent, rgba(255,214,150,0.2), transparent)`,
            opacity: (0.35 + 0.65 * rise) * (0.7 + 0.3 * Math.sin(t * 0.5 + i * 1.7)),
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// 7 · Línea de días cumplidos
const DayLine: React.FC<DP> = ({ f, d, pal }) => {
  const x0 = 220;
  const x1 = 1700;
  const y = 560;
  const n = 20;
  const prog = interpolate(f, [15, d * 0.85], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: x0, top: y, width: (x1 - x0) * prog, height: 2, backgroundColor: pal.accent, boxShadow: `0 0 18px ${pal.glow}` }} />
      {Array.from({ length: n + 1 }, (_, i) => {
        const s = interpolate(prog * n - i, [0, 1], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x0 + ((x1 - x0) * i) / n - 1,
              top: y - 16 * s,
              width: 2,
              height: 32 * s,
              backgroundColor: pal.accent,
              opacity: 0.85,
            }}
          />
        );
      })}
      <GlowDot x={x0 + (x1 - x0) * prog} y={y} r={8} color="#fff3d6" glow={pal.glow} opacity={prog > 0 ? 1 : 0} />
    </AbsoluteFill>
  );
};

// 8 · Destellos prestados que se apagan
const FLASHES = Array.from({ length: 26 }, (_, i) => ({
  x: random(`fx8-${i}`) * W,
  y: random(`fy8-${i}`) * H,
  r: 30 + random(`fr8-${i}`) * 60,
  sp: 0.6 + random(`fv8-${i}`) * 1.6,
  ph: random(`fp8-${i}`) * 10,
}));

const Flicker: React.FC<DP> = ({ f, d, pal }) => {
  const t = f / FPS;
  const dim = interpolate(f, [d * 0.6, d * 0.7, d * 0.9, d], [0, 0.88, 0.88, 0.3], clamp);
  return (
    <AbsoluteFill>
      {FLASHES.map((s, i) => (
        <Halo
          key={i}
          x={s.x}
          y={s.y}
          r={s.r}
          color={pal.glow}
          opacity={Math.pow(Math.max(0, Math.sin(t * s.sp + s.ph)), 8) * 0.9 * (1 - dim)}
        />
      ))}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dim * 0.7 }} />
      <Halo x={960} y={450} r={260} color={pal.glow} opacity={0.5 + dim * 0.4} />
      <GlowDot x={960} y={450} r={12} color="#fff3d6" glow={pal.glow} opacity={1} />
    </AbsoluteFill>
  );
};

// 9 · Vela lejana
const Candle:React.FC<{ f: number; pal: Palette }> = ({ f, pal }) => {
  const k = 1 + 0.07 * Math.sin(f * 0.55) + 0.05 * Math.sin(f * 1.37 + 2) + 0.03 * Math.sin(f * 2.9);
  const o = interpolate(f, [0, 45], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Halo x={960} y={470} r={460 * k} color={pal.glow} opacity={0.55} />
      <div
        style={{
          position: "absolute",
          left: 960 - 8,
          top: 500,
          width: 16,
          height: 130,
          background: "linear-gradient(180deg, #d9c9a8, #3a3125)",
          opacity: 0.6,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 960 - 12,
          top: 470 - 34 * k + 20,
          width: 24,
          height: 62 * k,
          borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
          background: "linear-gradient(180deg, #fff6d8 0%, #ffbf55 60%, rgba(255,150,40,0) 100%)",
          boxShadow: `0 0 40px 12px ${pal.glow}`,
          transform: `rotate(${Math.sin(f * 0.4) * 3}deg)`,
        }}
      />
    </AbsoluteFill>
  );
};

// 10 · Raíces que crecen
const Roots: React.FC<DP> = ({ f, d, pal }) => {
  const defs: [string, number, number][] = [
    ["M960 260 L960 430", 0.03, 0.18],
    ["M960 430 C960 530 820 570 740 710 S 640 870 600 1000", 0.16, 0.5],
    ["M960 430 C960 550 1100 590 1180 710 S 1290 870 1330 1000", 0.18, 0.52],
    ["M960 430 C950 570 930 710 940 870 S 900 990 880 1060", 0.24, 0.6],
    ["M740 710 C700 750 620 750 560 810", 0.45, 0.65],
    ["M1180 710 C1230 750 1300 740 1380 800", 0.48, 0.68],
    ["M940 870 C990 910 1040 930 1090 1010", 0.58, 0.8],
  ];
  const paths = defs.map(([p, a, b]) => ({ d: p, from: a * d, to: b * d }));
  return <DrawPaths paths={paths} f={f} pal={pal} width={3} />;
};

// 11 · Chispas que se multiplican
const Sparks: React.FC<DP> = ({ f, d, pal }) => {
  const t = f / FPS;
  return (
    <AbsoluteFill>
      {Array.from({ length: 9 }, (_, i) => {
        const cue = (0.08 + i * 0.085) * d;
        const s = interpolate(f, [cue, cue + 14], [0, 1], out);
        return (
          <GlowDot
            key={i}
            x={960 + (i - 4) * 150}
            y={520 + Math.sin(t * 1.5 + i) * 7}
            r={8 * s + 1}
            color="#fff1cf"
            glow={pal.glow}
            opacity={s}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// 12 y cierre · Luz que llena el encuadre
const Bloom: React.FC<DP> = ({ f, d, pal }) => (
  <AbsoluteFill>
    <Halo
      x={960}
      y={540}
      r={interpolate(f, [0, d], [180, 1300], clamp)}
      color={pal.glow}
      opacity={interpolate(f, [0, 40], [0, 1], clamp)}
    />
  </AbsoluteFill>
);

const DecorView: React.FC<DP & { decor: Decor }> = ({ decor, f, d, pal }) => {
  switch (decor) {
    case "glow": return <GlowDecor f={f} d={d} pal={pal} />;
    case "dots": return <Dots f={f} d={d} pal={pal} />;
    case "eyes": return <Eyes f={f} pal={pal} />;
    case "circle": return <Circle f={f} pal={pal} />;
    case "fork": return <Fork f={f} pal={pal} />;
    case "rays": return <Rays f={f} d={d} pal={pal} />;
    case "dayline": return <DayLine f={f} d={d} pal={pal} />;
    case "flicker": return <Flicker f={f} d={d} pal={pal} />;
    case "candle": return <Candle f={f} pal={pal} />;
    case "roots": return <Roots f={f} d={d} pal={pal} />;
    case "sparks": return <Sparks f={f} d={d} pal={pal} />;
    case "bloom": return <Bloom f={f} d={d} pal={pal} />;
    default: return null;
  }
};

/* =====================================================================
   TÍTULO DE ESCENA (corto, no subtítulo)
   ===================================================================== */

const Title: React.FC<{ scene: SceneDef; f: number; d: number; pal: Palette }> = ({ scene, f, d, pal }) => {
  const delay = 24;
  const base = interpolate(f, [delay, delay + 36], [0, 1], out);
  const drift = interpolate(f, [0, d], [0, -14], clamp);
  const mode = scene.titleMode;

  let content: React.ReactNode;
  if (mode === "letters") {
    content = Array.from(scene.title).map((ch, i) => {
      const o = interpolate(f, [delay + i * 2.5, delay + i * 2.5 + 10], [0, 1], clamp);
      return (
        <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: o, transform: `translateY(${(1 - o) * 14}px)` }}>
          {ch}
        </span>
      );
    });
  } else if (mode === "words") {
    content = scene.title.split(" ").map((w, i) => {
      const o = interpolate(f, [delay + i * 16, delay + i * 16 + 14], [0, 1], clamp);
      return (
        <span key={i} style={{ display: "inline-block", marginRight: "0.28em", opacity: o, transform: `translateY(${(1 - o) * 16}px)` }}>
          {w}
        </span>
      );
    });
  } else {
    content = (
      <span
        style={{
          display: "inline-block",
          opacity: base,
          filter: `blur(${(1 - base) * 14}px)`,
          transform: `translateY(${(1 - base) * 18}px) scale(${mode === "scale" ? 0.96 + 0.04 * base : 1})`,
        }}
      >
        {scene.title}
      </span>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: scene.titleY ?? 760,
        textAlign: "center",
        transform: `translateY(${drift}px)`,
      }}
    >
      <div
        style={{
          fontFamily: SERIF,
          fontSize: scene.titleSize ?? 92,
          fontWeight: 500,
          color: "#f3eee3",
          lineHeight: 1.1,
          textShadow: "0 4px 40px rgba(0,0,0,0.7)",
          padding: "0 120px",
        }}
      >
        {content}
      </div>
      <div style={{ width: 170 * base, height: 2, margin: "34px auto 0", backgroundColor: pal.accent, opacity: 0.85 }} />
    </div>
  );
};

/* =====================================================================
   ESCENA COMPLETA
   ===================================================================== */

const TRANSITIONS = ["slide", "zoom", "blur"] as const;

const SceneView: React.FC<{ scene: SceneDef; index: number; tail: number; isFirst: boolean }> = ({
  scene, index, tail, isFirst,
}) => {
  const f = useCurrentFrame();
  const nominal = scene.seconds * FPS;
  const d = nominal + tail;
  const pal = PAL[scene.palette];
  const cam = getCamera(scene.camera, f, d);

  const tin = isFirst
    ? interpolate(f, [0, 45], [0, 1], clamp)
    : interpolate(f, [0, T], [0, 1], inOut);
  const enter = isFirst ? 0 : 1 - tin;
  const exit = tail > 0 ? interpolate(f, [nominal, nominal + tail], [0, 1], inOut) : 0;

  const mode = TRANSITIONS[index % TRANSITIONS.length];
  const transform =
    mode === "slide"
      ? `translateX(${enter * 160 - exit * 160}px)`
      : mode === "zoom"
      ? `scale(${1 + enter * 0.07 - exit * 0.04})`
      : undefined;
  const filter = mode === "blur" ? `blur(${(enter + exit) * 12}px)` : undefined;

  const [vx, vy] = scene.flow;
  const dens = scene.density;
  const bk = scene.bokeh ? 2.4 : 1;

  return (
    <AbsoluteFill style={{ opacity: tin, transform, filter }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${pal.top} 0%, ${pal.bottom} 100%)` }} />

      <Layer cam={cam} depth={0.4}>
        <Fog seed={scene.id} f={f} pal={pal} speed={1} opacity={0.85} />
      </Layer>

      <Layer cam={cam} depth={0.5}>
        <Particles seed={`${scene.id}-far`} count={Math.round(34 * dens)} size={[1, 2.2]} vx={vx * 0.5} vy={vy * 0.5} alpha={0.55} blur={0} color={pal.accent} orbit={scene.orbit} f={f} />
      </Layer>

      <Layer cam={cam} depth={0.8}>
        <DecorView decor={scene.decor} f={f} d={d} pal={pal} />
      </Layer>

      <Layer cam={cam} depth={0.9}>
        <Particles seed={`${scene.id}-mid`} count={Math.round(22 * dens)} size={[2, 4.5]} vx={vx} vy={vy} alpha={0.75} blur={0} color={pal.accent} orbit={scene.orbit} f={f} />
      </Layer>

      <Layer cam={cam} depth={0.3}>
        <Title scene={scene} f={f} d={d} pal={pal} />
      </Layer>

      <Layer cam={cam} depth={1.4}>
        <Fog seed={scene.id + 100} f={f} pal={pal} speed={1.7} opacity={0.3} />
      </Layer>

      <Layer cam={cam} depth={1.7}>
        <Particles seed={`${scene.id}-near`} count={Math.max(2, Math.round(8 * dens))} size={[6 * bk, 14 * bk]} vx={vx * 2.2} vy={vy * 2.2} alpha={0.3} blur={3} color={pal.accent} f={f} />
      </Layer>

      <AbsoluteFill
        style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.72) 100%)" }}
      />

      {mode === "slide" && !isFirst && f < T ? (
        <div
          style={{
            position: "absolute",
            top: -100,
            height: H + 200,
            width: 260,
            left: interpolate(f, [0, T], [-300, W + 100], clamp),
            transform: "skewX(-15deg)",
            background: `linear-gradient(90deg, transparent, ${pal.glow}, transparent)`,
            opacity: 0.35,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/* =====================================================================
   COMPOSICIÓN PRINCIPAL
   ===================================================================== */

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const blackout = interpolate(frame, [TOTAL_FRAMES - 36, TOTAL_FRAMES], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      {/* Único audio del video */}
      <Audio src={staticFile("locucion.mp3")} />

      {TIMELINE.map((s, i) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.seconds * FPS + T}>
          <SceneView scene={s} index={i} tail={T} isFirst={i === 0} />
        </Sequence>
      ))}

      <Sequence from={VOICE_FRAMES} durationInFrames={CLOSING_SECONDS * FPS}>
        <SceneView scene={CLOSING} index={SCENES.length} tail={0} isFirst={false} />
      </Sequence>

      <AbsoluteFill style={{ backgroundColor: "#000000", opacity: blackout, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};