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

// ───────────── CONFIGURACIÓN (edita aquí) ─────────────
const AUDIO_VOZ = "ley32.mp3"; // <- nombre exacto de tu locución en /public
const AMBIENTE: string | null = null; // "wind.mp3" o "rain.mp3" si existe en /public; null = sin ambiente
const VOL_AMBIENTE = 0.08;
const MARCA = "Emmanuel con su filosofía";

export const LEY32_DURATION = 1470; // 1380 de voz (46s) + 90 de cierre (3s) = 49s
const VOZ_FRAMES = 1380;

// ───────────── FUENTES ─────────────
const { fontFamily: PLAYFAIR } = loadPlayfair("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});
const { fontFamily: INTER } = loadInter("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});

// ───────────── PALETA ─────────────
const GOLD = "#C9A24A";
const GOLD_SOFT = "#E8D3A0";
const CREAM = "#F2EBDD";

// ───────────── ESCENAS ─────────────
type SceneData = {
  from: number;
  to: number;
  title: string;
  subtitle: string;
};

const SCENES: SceneData[] = [
  { from: 0, to: 210, title: "PREFIEREN CREER", subtitle: "Que detenerse a pensar" },
  { from: 210, to: 510, title: "LEY 32 DEL PODER", subtitle: "Creer pesa menos que analizar" },
  { from: 510, to: 930, title: "CERTEZA Y PERTENENCIA", subtitle: "Mueven más que los datos fríos" },
  { from: 930, to: 1380, title: "EL PODER DE LA CONVICCIÓN", subtitle: "La mente busca dónde apoyarse" },
];

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ───────────── FONDO ANIMADO ─────────────
const PARTICLES = Array.from({ length: 38 }, (_, i) => ({
  x: random(`px-${i}`) * 1080,
  startY: random(`py-${i}`) * 1920,
  speed: 0.5 + random(`ps-${i}`) * 1.4,
  size: 3 + random(`pz-${i}`) * 7,
  phase: random(`pp-${i}`) * Math.PI * 2,
  drift: 10 + random(`pd-${i}`) * 30,
  gold: random(`pg-${i}`) > 0.35,
}));

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(165deg, #0b0b0d 0%, #15100b 48%, #1a0a10 100%)",
        overflow: "hidden",
      }}
    >
      {/* Luz dorada que se desplaza */}
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 1200,
          left: `${50 + Math.sin(t * 0.5) * 22}%`,
          top: `${30 + Math.cos(t * 0.35) * 14}%`,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(201,162,74,0.24) 0%, rgba(201,162,74,0) 65%)",
          filter: "blur(40px)",
        }}
      />
      {/* Luz borgoña en contrafase */}
      <div
        style={{
          position: "absolute",
          width: 1400,
          height: 1400,
          left: `${50 - Math.sin(t * 0.4) * 25}%`,
          top: `${72 - Math.cos(t * 0.3) * 12}%`,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(115,22,44,0.40) 0%, rgba(115,22,44,0) 65%)",
          filter: "blur(50px)",
        }}
      />
      {/* Partículas ascendentes */}
      {PARTICLES.map((p, i) => {
        const y = (((p.startY - frame * p.speed) % 1920) + 1920) % 1920;
        const x = p.x + Math.sin(t * 0.6 + p.phase) * p.drift;
        const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.6 + p.phase));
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
              background: p.gold ? GOLD_SOFT : "#ffffff",
              opacity: twinkle,
              boxShadow: p.gold ? `0 0 ${p.size * 3}px ${GOLD}` : "none",
              filter: "blur(0.6px)",
            }}
          />
        );
      })}
      {/* Viñeta */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

// ───────────── ESCENA DE TEXTO ─────────────
const SceneText: React.FC<{
  data: SceneData;
  index: number;
  total: number;
}> = ({ data, index, total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duration = data.to - data.from;

  const fadeIn = interpolate(frame, [0, 15], [0, 1], CLAMP);
  const fadeOut = interpolate(frame, [duration - 12, duration], [1, 0], CLAMP);
  const opacity = Math.min(fadeIn, fadeOut);

  const titleSpring = spring({ frame, fps, config: { damping: 200 } });
  const translateY = interpolate(titleSpring, [0, 1], [50, 0]);
  const scale = interpolate(frame, [0, duration], [1, 1.05], CLAMP);
  const letterSpacing = interpolate(frame, [0, 45], [0.14, 0.04], {
    ...CLAMP,
  });

  const lineSpring = spring({ frame: frame - 10, fps, config: { damping: 200 } });
  const lineWidth = interpolate(lineSpring, [0, 1], [0, 280]);

  const subOpacity = interpolate(frame, [22, 42], [0, 1], CLAMP);
  const subY = interpolate(frame, [22, 42], [24, 0], CLAMP);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        // Zona segura TikTok/Shorts: margen superior ~300, inferior ~440
        paddingTop: 300,
        paddingBottom: 440,
        paddingLeft: 100,
        paddingRight: 120,
        opacity,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          transform: `translateY(${translateY}px) scale(${scale})`,
        }}
      >
        <div
          style={{
            fontFamily: INTER,
            fontWeight: 500,
            fontSize: 30,
            letterSpacing: "0.4em",
            color: GOLD,
            marginBottom: 44,
          }}
        >
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </div>

        <div
          style={{
            fontFamily: PLAYFAIR,
            fontWeight: 900,
            fontSize: 96,
            lineHeight: 1.12,
            letterSpacing: `${letterSpacing}em`,
            color: CREAM,
            textShadow: "0 6px 40px rgba(0,0,0,0.6)",
          }}
        >
          {data.title}
        </div>

        <div
          style={{
            height: 3,
            width: lineWidth,
            margin: "48px 0",
            background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          }}
        />

        <div
          style={{
            fontFamily: INTER,
            fontWeight: 400,
            fontSize: 44,
            lineHeight: 1.35,
            letterSpacing: "0.04em",
            color: GOLD_SOFT,
            opacity: subOpacity,
            transform: `translateY(${subY}px)`,
          }}
        >
          {data.subtitle}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── CIERRE CON MARCA (letra por letra) ─────────────
const ClosingBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 10], [0, 1], CLAMP);

  const dividerSpring = spring({ frame, fps, config: { damping: 200 } });
  const dividerWidth = interpolate(dividerSpring, [0, 1], [0, 620]);

  // Typewriter: empieza en el frame 12 y termina completo hacia el frame 50 (quedan ~40 frames fijos)
  const typed = Math.max(
    0,
    Math.min(MARCA.length, Math.floor((frame - 12) / 1.4))
  );
  const cursorOpacity = Math.floor(frame / 8) % 2 === 0 ? 1 : 0.15;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 300,
        paddingBottom: 440,
        paddingLeft: 60,
        paddingRight: 60,
        opacity: fadeIn,
      }}
    >
      <div
        style={{
          width: dividerWidth,
          height: 3,
          marginBottom: 56,
          background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          boxShadow: `0 0 24px ${GOLD}`,
        }}
      />
      <div
        style={{
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 46,
          letterSpacing: "0.05em",
          color: CREAM,
          whiteSpace: "nowrap",
        }}
      >
        <span>{MARCA.slice(0, typed)}</span>
        {/* Cursor sin desplazar el centrado */}
        <span
          style={{
            display: "inline-block",
            width: 0,
            position: "relative",
            opacity: cursorOpacity,
          }}
        >
          <span
            style={{
              position: "absolute",
              left: 3,
              top: "0.12em",
              width: 3,
              height: "0.85em",
              background: GOLD,
            }}
          />
        </span>
        {/* Texto restante invisible: mantiene el centrado estable */}
        <span style={{ opacity: 0 }}>{MARCA.slice(typed)}</span>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── COMPOSICIÓN PRINCIPAL ─────────────
export const Ley32: React.FC = () => {
  const frame = useCurrentFrame();

  const ambientVolume = interpolate(
    frame,
    [0, 30, LEY32_DURATION - 30, LEY32_DURATION],
    [0, VOL_AMBIENTE, VOL_AMBIENTE, 0],
    CLAMP
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0b0d" }}>
      <Background />

      {SCENES.map((scene, i) => (
        <Sequence
          key={scene.title}
          from={scene.from}
          durationInFrames={scene.to - scene.from}
        >
          <SceneText data={scene} index={i} total={SCENES.length} />
        </Sequence>
      ))}

      <Sequence from={VOZ_FRAMES} durationInFrames={LEY32_DURATION - VOZ_FRAMES}>
        <ClosingBrand />
      </Sequence>

      {/* Locución sin corte prematuro */}
      <Audio src={staticFile("locucion.mp3")} />

      {/* Ambiente opcional */}
      {AMBIENTE ? (
        <Audio src={staticFile("wind.mp3")} volume={ambientVolume} loop />
      ) : null}
    </AbsoluteFill>
  );
};