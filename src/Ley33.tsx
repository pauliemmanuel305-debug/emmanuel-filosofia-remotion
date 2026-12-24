import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

/* ------------------------------------------------------------------ */
/* CONFIGURACIÓN EDITABLE                                              */
/* ------------------------------------------------------------------ */
const AUDIO_VOZ = "ley33.mp3";
const AMBIENTE: string | null = null; // "wind.mp3" | "rain.mp3" | null

const VOZ_FRAMES = 1290; // 43 s @ 30 FPS
const CIERRE_FRAMES = 90; // 3 s
export const LEY33_DURATION = VOZ_FRAMES + CIERRE_FRAMES; // 1380

const W = 1080;
const H = 1920;

const SAFE = {
  top: 300,
  bottom: 440,
  left: 100,
  right: 110,
} as const;

/* ------------------------------------------------------------------ */
/* FUENTES                                                             */
/* ------------------------------------------------------------------ */
const { fontFamily: playfair } = loadPlayfair("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});
const { fontFamily: playfairItalic } = loadPlayfair("italic", {
  weights: ["500"],
  subsets: ["latin"],
});
const { fontFamily: inter } = loadInter("normal", {
  weights: ["400", "500"],
  subsets: ["latin"],
});

/* ------------------------------------------------------------------ */
/* PALETA                                                              */
/* ------------------------------------------------------------------ */
const GOLD = "#D4AF37";
const GOLD_SOFT = "#F1D98A";
const IVORY = "#F6F0E1";
const BG_DARK = "#07070C";

/* ------------------------------------------------------------------ */
/* ESCENAS (contiguas: el `to` de una es el `from` de la siguiente)    */
/* ------------------------------------------------------------------ */
type SceneData = {
  from: number;
  to: number;
  title: string;
  subtitle: string;
};

const SCENES: readonly SceneData[] = [
  {
    from: 0,
    to: 258,
    title: "EL PUNTO CIEGO",
    subtitle: "Todos tenemos una grieta escondida",
  },
  {
    from: 258,
    to: 542,
    title: "LEY 33 DEL PODER",
    subtitle: "Descubre el punto débil de cada persona",
  },
  {
    from: 542,
    to: 877,
    title: "LO QUE MÁS LES PESA",
    subtitle: "Inseguridad, orgullo, vanidad o prisa",
  },
  {
    from: 877,
    to: VOZ_FRAMES,
    title: "OBSERVAR CON CALMA",
    subtitle: "Quien lee la grieta no actúa a ciegas",
  },
];

/* ------------------------------------------------------------------ */
/* FONDO ANIMADO CONTINUO (usa el frame global, fuera de Sequences)    */
/* ------------------------------------------------------------------ */
const PARTICLE_COUNT = 46;

type Particle = {
  x: number;
  size: number;
  speed: number;
  offset: number;
  phase: number;
  alpha: number;
};

const PARTICLES: readonly Particle[] = Array.from(
  { length: PARTICLE_COUNT },
  (_, i) => ({
    x: random(`px-${i}`) * W,
    size: 3 + random(`ps-${i}`) * 6,
    speed: 0.5 + random(`pv-${i}`) * 1.3,
    offset: random(`po-${i}`) * (H + 40),
    phase: random(`pp-${i}`) * Math.PI * 2,
    alpha: 0.25 + random(`pa-${i}`) * 0.5,
  }),
);

const Background: React.FC = () => {
  const frame = useCurrentFrame();

  const l1x = 30 + Math.sin(frame / 140) * 14;
  const l1y = 22 + Math.cos(frame / 170) * 8;
  const l2x = 72 + Math.cos(frame / 160) * 12;
  const l2y = 70 + Math.sin(frame / 130) * 9;
  const l3x = 50 + Math.sin(frame / 200 + 1) * 18;
  const l3y = 46 + Math.cos(frame / 180 + 2) * 12;

  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      <AbsoluteFill
        style={{
          background: `
            radial-gradient(900px 900px at ${l1x}% ${l1y}%, rgba(212,175,55,0.16), transparent 65%),
            radial-gradient(1000px 1000px at ${l2x}% ${l2y}%, rgba(90,60,140,0.18), transparent 65%),
            radial-gradient(700px 700px at ${l3x}% ${l3y}%, rgba(212,175,55,0.07), transparent 70%)
          `,
        }}
      />
      {PARTICLES.map((p, i) => {
        const span = H + p.size * 2;
        const travelled = (frame * p.speed + p.offset) % span;
        const progress = travelled / span;
        const y = H + p.size - travelled;
        const x = p.x + Math.sin(frame / 45 + p.phase) * 22;
        const opacity = interpolate(
          progress,
          [0, 0.1, 0.85, 1],
          [0, p.alpha, p.alpha, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: GOLD_SOFT,
              opacity,
              boxShadow: `0 0 ${p.size * 3}px rgba(241,217,138,0.7)`,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.72) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* ESCENA DE CONTENIDO                                                 */
/* ------------------------------------------------------------------ */
const ContentScene: React.FC<{
  title: string;
  subtitle: string;
  duration: number;
  index: number;
}> = ({ title, subtitle, duration, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleIn = spring({ frame, fps, config: { damping: 200 } });
  const dividerIn = spring({
    frame: frame - 8,
    fps,
    config: { damping: 200 },
  });
  const subtitleIn = spring({
    frame: frame - 14,
    fps,
    config: { damping: 200 },
  });

  const fadeOut = interpolate(frame, [duration - 12, duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        paddingTop: SAFE.top,
        paddingBottom: SAFE.bottom,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeOut,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          width: "100%",
        }}
      >
        <div
          style={{
            fontFamily: playfair,
            fontWeight: 900,
            fontSize: 104,
            lineHeight: 1.12,
            letterSpacing: 3,
            color: IVORY,
            textShadow: "0 6px 40px rgba(212,175,55,0.35)",
            opacity: interpolate(titleIn, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(titleIn, [0, 1], [50, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
          }}
        >
          {title}
        </div>

        <div
          style={{
            marginTop: 48,
            marginBottom: 48,
            height: 3,
            borderRadius: 2,
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
            width: interpolate(dividerIn, [0, 1], [0, 420], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />

        <div
          style={{
            fontFamily: inter,
            fontWeight: 400,
            fontSize: 48,
            lineHeight: 1.35,
            color: GOLD_SOFT,
            opacity: interpolate(subtitleIn, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            transform: `translateY(${interpolate(subtitleIn, [0, 1], [30, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
          }}
        >
          {subtitle}
        </div>

        <div style={{ display: "flex", gap: 14, marginTop: 70 }}>
          {SCENES.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === index ? 36 : 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: i === index ? GOLD : "rgba(246,240,225,0.25)",
              }}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CIERRE: ClosingBrand (frame 1290 → 1380)                            */
/* ------------------------------------------------------------------ */
const FIRMA = "Emmanuel con su filosofía";
const TYPE_START = 16; // local (global 1306)
const TYPE_END = 42; // local (global 1332) < 1335

const ClosingBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phraseIn = spring({ frame: frame - 3, fps, config: { damping: 200 } });
  const dividerIn = spring({ frame: frame - 8, fps, config: { damping: 200 } });

  const typed = Math.floor(
    interpolate(frame, [TYPE_START, TYPE_END], [0, FIRMA.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const visible = FIRMA.slice(0, typed);
  const hidden = FIRMA.slice(typed);

  const signatureOpacity = interpolate(
    frame,
    [TYPE_START - 2, TYPE_START + 2],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill
      style={{
        paddingTop: SAFE.top,
        paddingBottom: SAFE.bottom,
        paddingLeft: SAFE.left,
        paddingRight: SAFE.right,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div
        style={{
          fontFamily: playfair,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.25,
          textAlign: "center",
          color: IVORY,
          textShadow: "0 4px 30px rgba(212,175,55,0.3)",
          opacity: interpolate(phraseIn, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(phraseIn, [0, 1], [40, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}px)`,
        }}
      >
        Reflexiona y crece cada día 🌱
      </div>

      <div
        style={{
          height: 4,
          borderRadius: 2,
          background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          boxShadow: "0 0 24px rgba(212,175,55,0.6)",
          width: interpolate(dividerIn, [0, 1], [0, 520], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      <div
        style={{
          fontFamily: playfairItalic,
          fontStyle: "italic",
          fontWeight: 500,
          fontSize: 46,
          paddingLeft: 60,
          paddingRight: 60,
          whiteSpace: "nowrap",
          textAlign: "center",
          color: GOLD_SOFT,
          opacity: signatureOpacity,
        }}
      >
        <span>{visible}</span>
        <span style={{ opacity: 0 }}>{hidden}</span>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* COMPOSICIÓN PRINCIPAL                                               */
/* ------------------------------------------------------------------ */
export const Ley33: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG_DARK }}>
      {/* Audio de voz: sin Sequence, se reproduce limpio desde el frame 0 */}
      <Audio src={staticFile("locucion.mp3")} />
      {AMBIENTE !== null ? (
        <Audio src={staticFile(AMBIENTE)} volume={0.12} loop />
      ) : null}

      <Background />

      {SCENES.map((scene, i) => (
        <Sequence
          key={scene.title}
          from={scene.from}
          durationInFrames={scene.to - scene.from}
          name={`Escena ${i + 1}`}
        >
          <ContentScene
            title={scene.title}
            subtitle={scene.subtitle}
            duration={scene.to - scene.from}
            index={i}
          />
        </Sequence>
      ))}

      <Sequence
        from={VOZ_FRAMES}
        durationInFrames={LEY33_DURATION - VOZ_FRAMES}
        name="ClosingBrand"
      >
        <ClosingBrand />
      </Sequence>
    </AbsoluteFill>
  );
};
