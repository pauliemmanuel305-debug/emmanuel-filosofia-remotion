import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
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
const AUDIO_VOZ = "ley34.mp3";
const AMBIENTE: string | null = null; // "wind.mp3" | "rain.mp3" | null

const VOZ_FRAMES = 1110; // 37 s @ 30 FPS
const CIERRE_FRAMES = 90; // 3 s
export const LEY34_DURATION = VOZ_FRAMES + CIERRE_FRAMES; // 1200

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
/* PALETA (papel cálido, tinta, óxido)                                 */
/* ------------------------------------------------------------------ */
const PAPER = "#EFE3CC";
const INK = "#2A2018";
const BROWN = "#5B4632";
const RUST = "#A4452B";
const HIGHLIGHT = "rgba(236,190,70,0.55)";

const CL = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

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
    to: 266,
    title: "TU PROPIO LÍMITE",
    subtitle: "Cómo te tratas define el trato de los demás",
  },
  {
    from: 266,
    to: 577,
    title: "LEY 34 DEL PODER",
    subtitle: "Actúa con dignidad y postura propia",
  },
  {
    from: 577,
    to: 866,
    title: "SIN SHOW, CON POSTURA",
    subtitle: "Quien se rebaja enseña a que lo subestimen",
  },
  {
    from: 866,
    to: VOZ_FRAMES,
    title: "VALOR Y COHERENCIA",
    subtitle: "La calma firme ordena el respeto",
  },
];

/* ------------------------------------------------------------------ */
/* FONDO: PAPEL / LIBRETA CON GRANO Y LUZ VARIABLE (frame global)      */
/* ------------------------------------------------------------------ */
const GRAIN_URI =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const Background: React.FC = () => {
  const frame = useCurrentFrame();

  const lightX = 38 + Math.sin(frame / 210) * 16 + Math.sin(frame / 67) * 3;
  const lightY = 28 + Math.cos(frame / 250) * 10;
  const intensity = 0.8 + Math.sin(frame / 95) * 0.14 + Math.sin(frame / 23) * 0.04;

  const grainStep = Math.floor(frame / 2);
  const grainX = (grainStep % 7) * 37;
  const grainY = (grainStep % 5) * 53;

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {/* manchas de papel envejecido */}
      <AbsoluteFill
        style={{
          background: `
            radial-gradient(700px 600px at 12% 88%, rgba(150,100,50,0.22), transparent 70%),
            radial-gradient(800px 700px at 95% 12%, rgba(160,110,60,0.18), transparent 70%),
            radial-gradient(500px 500px at 70% 60%, rgba(190,150,90,0.12), transparent 70%)
          `,
        }}
      />
      {/* renglones de libreta */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0px, transparent 63px, rgba(80,110,140,0.17) 63px, rgba(80,110,140,0.17) 64px)",
          backgroundPosition: "0 40px",
        }}
      />
      {/* margen rojo */}
      <div
        style={{
          position: "absolute",
          left: 78,
          top: 0,
          bottom: 0,
          width: 2,
          backgroundColor: "rgba(180,70,60,0.28)",
        }}
      />
      {/* luz cálida suave */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(1000px 1000px at ${lightX}% ${lightY}%, rgba(255,243,205,${(
            0.5 * intensity
          ).toFixed(3)}), transparent 70%)`,
        }}
      />
      {/* grano */}
      <AbsoluteFill
        style={{
          backgroundImage: GRAIN_URI,
          backgroundPosition: `${grainX}px ${grainY}px`,
          mixBlendMode: "multiply",
          opacity: 0.55,
        }}
      />
      {/* viñeta cálida */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(70,40,15,0.38) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* ELEMENTOS DE MANO: subrayado trazado, resaltador                    */
/* ------------------------------------------------------------------ */
type UnderlineVariant = "wave" | "double" | "straight";

const UNDERLINE_PATHS: Record<UnderlineVariant, readonly string[]> = {
  wave: ["M5 18 C 60 4, 110 30, 170 14 S 280 6, 340 18 S 450 28, 595 9"],
  double: [
    "M5 10 C 150 4, 300 14, 595 6",
    "M20 24 C 180 18, 340 28, 580 19",
  ],
  straight: ["M4 15 C 200 11, 400 19, 596 13"],
};

const HandUnderline: React.FC<{
  variant: UnderlineVariant;
  width: number;
  progress: number; // 0..1
  color?: string;
  strokeWidth?: number;
}> = ({ variant, width, progress, color = RUST, strokeWidth = 5 }) => {
  return (
    <svg
      width={width}
      height={(width / 600) * 30}
      viewBox="0 0 600 30"
      style={{ display: "block", overflow: "visible" }}
    >
      {UNDERLINE_PATHS[variant].map((d, i) => {
        const local = interpolate(progress, [i * 0.35, 0.65 + i * 0.35], [0, 1], CL);
        return (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - local}
          />
        );
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* UTILIDADES DE ANIMACIÓN                                             */
/* ------------------------------------------------------------------ */
const useSoft = (delay: number, damping = 200): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
};

const useFadeOut = (duration: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [duration - 10, duration], [1, 0], CL);
};

const sceneFrame = (align: "flex-start" | "center" | "flex-end"): React.CSSProperties => ({
  paddingTop: SAFE.top,
  paddingBottom: SAFE.bottom,
  paddingLeft: SAFE.left,
  paddingRight: SAFE.right,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  alignItems: align,
});

/* ------------------------------------------------------------------ */
/* ESCENA 1 — alineada a la izquierda, entrada lateral, subrayado onda */
/* ------------------------------------------------------------------ */
const SceneOne: React.FC<{ title: string; subtitle: string; duration: number }> = ({
  title,
  subtitle,
  duration,
}) => {
  const tIn = useSoft(0);
  const uIn = useSoft(16, 120);
  const sIn = useSoft(26);
  const out = useFadeOut(duration);

  return (
    <AbsoluteFill style={{ ...sceneFrame("flex-start"), opacity: out }}>
      <div
        style={{
          fontFamily: playfair,
          fontWeight: 900,
          fontSize: 104,
          lineHeight: 1.1,
          color: INK,
          textAlign: "left",
          opacity: interpolate(tIn, [0, 1], [0, 1], CL),
          transform: `translateX(${interpolate(tIn, [0, 1], [-90, 0], CL)}px) rotate(-1.5deg)`,
          transformOrigin: "left center",
        }}
      >
        {title}
      </div>
      <div style={{ marginTop: 10, marginLeft: 6 }}>
        <HandUnderline variant="wave" width={720} progress={uIn} />
      </div>
      <div
        style={{
          marginTop: 44,
          fontFamily: inter,
          fontWeight: 400,
          fontSize: 46,
          lineHeight: 1.35,
          color: BROWN,
          textAlign: "left",
          maxWidth: 800,
          opacity: interpolate(sIn, [0, 1], [0, 1], CL),
          transform: `translateY(${interpolate(sIn, [0, 1], [26, 0], CL)}px)`,
        }}
      >
        {subtitle}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* ESCENA 2 — centrada con respiro, resaltador que se pinta            */
/* ------------------------------------------------------------------ */
const SceneTwo: React.FC<{ title: string; subtitle: string; duration: number }> = ({
  title,
  subtitle,
  duration,
}) => {
  const frame = useCurrentFrame();
  const tIn = useSoft(0, 40);
  const hIn = useSoft(10, 160);
  const sIn = useSoft(30);
  const out = useFadeOut(duration);
  const breathe = 1 + Math.sin(frame / 38) * 0.008;

  return (
    <AbsoluteFill style={{ ...sceneFrame("center"), opacity: out }}>
      <div
        style={{
          position: "relative",
          display: "inline-block",
          textAlign: "center",
          transform: `scale(${breathe})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -18,
            right: -18,
            top: "52%",
            height: "40%",
            backgroundColor: HIGHLIGHT,
            borderRadius: "6px 16px 8px 14px",
            transform: "rotate(-1deg)",
            transformOrigin: "left center",
            clipPath: `inset(0 ${(1 - interpolate(hIn, [0, 1], [0, 1], CL)) * 100}% 0 0)`,
          }}
        />
        <div
          style={{
            position: "relative",
            fontFamily: playfair,
            fontWeight: 900,
            fontSize: 100,
            lineHeight: 1.15,
            color: INK,
            opacity: interpolate(tIn, [0, 1], [0, 1], CL),
            transform: `scale(${interpolate(tIn, [0, 1], [0.92, 1], CL)})`,
          }}
        >
          {title}
        </div>
      </div>
      <div
        style={{
          marginTop: 70,
          fontFamily: playfairItalic,
          fontStyle: "italic",
          fontWeight: 500,
          fontSize: 54,
          lineHeight: 1.3,
          color: BROWN,
          textAlign: "center",
          letterSpacing: interpolate(sIn, [0, 1], [6, 0.5], CL),
          opacity: interpolate(sIn, [0, 1], [0, 1], CL),
        }}
      >
        {subtitle}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* ESCENA 3 — alineada a la derecha, palabras escalonadas, doble línea */
/* ------------------------------------------------------------------ */
const WordIn: React.FC<{ word: string; delay: number }> = ({ word, delay }) => {
  const p = useSoft(delay, 90);
  return (
    <span
      style={{
        display: "inline-block",
        marginLeft: 22,
        opacity: interpolate(p, [0, 1], [0, 1], CL),
        transform: `translateX(${interpolate(p, [0, 1], [70, 0], CL)}px)`,
      }}
    >
      {word}
    </span>
  );
};

const SceneThree: React.FC<{ title: string; subtitle: string; duration: number }> = ({
  title,
  subtitle,
  duration,
}) => {
  const words = title.split(" ");
  const lastWordDelay = (words.length - 1) * 6;
  const uIn = useSoft(lastWordDelay + 14, 120);
  const sIn = useSoft(lastWordDelay + 24);
  const out = useFadeOut(duration);

  return (
    <AbsoluteFill style={{ ...sceneFrame("flex-end"), opacity: out }}>
      <div
        style={{
          fontFamily: playfair,
          fontWeight: 900,
          fontSize: 96,
          lineHeight: 1.12,
          color: INK,
          textAlign: "right",
          transform: "rotate(1.2deg)",
          transformOrigin: "right center",
        }}
      >
        {words.map((w, i) => (
          <WordIn key={`${w}-${i}`} word={w} delay={i * 6} />
        ))}
      </div>
      <div style={{ marginTop: 16, marginRight: 4 }}>
        <HandUnderline variant="double" width={640} progress={uIn} />
      </div>
      <div
        style={{
          marginTop: 44,
          fontFamily: inter,
          fontWeight: 400,
          fontSize: 46,
          lineHeight: 1.35,
          color: BROWN,
          textAlign: "right",
          maxWidth: 780,
          opacity: interpolate(sIn, [0, 1], [0, 1], CL),
          transform: `translateY(${interpolate(sIn, [0, 1], [-22, 0], CL)}px)`,
        }}
      >
        {subtitle}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* ESCENA 4 — izquierda baja, barra de tinta vertical, revelado en máscara */
/* ------------------------------------------------------------------ */
const SceneFour: React.FC<{ title: string; subtitle: string; duration: number }> = ({
  title,
  subtitle,
  duration,
}) => {
  const barIn = useSoft(0, 200);
  const tIn = useSoft(8, 60);
  const uIn = useSoft(34, 120);
  const sIn = useSoft(44, 160);
  const out = useFadeOut(duration);

  return (
    <AbsoluteFill
      style={{
        ...sceneFrame("flex-start"),
        justifyContent: "flex-end",
        paddingBottom: SAFE.bottom + 140,
        opacity: out,
      }}
    >
      <div style={{ display: "flex", flexDirection: "row", alignItems: "stretch", gap: 36 }}>
        <div
          style={{
            width: 8,
            borderRadius: 4,
            backgroundColor: RUST,
            transformOrigin: "bottom",
            transform: `scaleY(${interpolate(barIn, [0, 1], [0, 1], CL)})`,
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ overflow: "hidden", paddingBottom: 8 }}>
            <div
              style={{
                fontFamily: playfair,
                fontWeight: 900,
                fontSize: 98,
                lineHeight: 1.12,
                color: INK,
                textAlign: "left",
                transform: `translateY(${interpolate(tIn, [0, 1], [120, 0], CL)}px)`,
              }}
            >
              {title}
            </div>
          </div>
          <div style={{ marginTop: 6 }}>
            <HandUnderline variant="straight" width={560} progress={uIn} strokeWidth={7} />
          </div>
          <div
            style={{
              marginTop: 40,
              fontFamily: playfairItalic,
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: 52,
              lineHeight: 1.3,
              color: BROWN,
              textAlign: "left",
              maxWidth: 740,
              opacity: interpolate(sIn, [0, 1], [0, 1], CL),
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* CIERRE: ClosingBrand (frame 1110 → 1200)                            */
/* ------------------------------------------------------------------ */
const FIRMA = "Emmanuel con su filosofía";
const TYPE_START = 14; // local (global 1124)
const TYPE_END = 40; // local (global 1150) < 1155

const ClosingBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phraseIn = spring({ frame: frame - 3, fps, config: { damping: 200 } });
  const dividerIn = spring({ frame: frame - 8, fps, config: { damping: 200 } });

  const typed = Math.floor(
    interpolate(frame, [TYPE_START, TYPE_END], [0, FIRMA.length], CL),
  );
  const visible = FIRMA.slice(0, typed);
  const hidden = FIRMA.slice(typed);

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
          color: INK,
          opacity: interpolate(phraseIn, [0, 1], [0, 1], CL),
          transform: `translateY(${interpolate(phraseIn, [0, 1], [30, 0], CL)}px)`,
        }}
      >
        Reflexiona y crece cada día 🌱
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            height: 2,
            width: interpolate(dividerIn, [0, 1], [0, 200], CL),
            backgroundColor: RUST,
            opacity: 0.8,
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: RUST,
            opacity: interpolate(dividerIn, [0, 1], [0, 0.9], CL),
          }}
        />
        <div
          style={{
            height: 2,
            width: interpolate(dividerIn, [0, 1], [0, 200], CL),
            backgroundColor: RUST,
            opacity: 0.8,
          }}
        />
      </div>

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
          color: BROWN,
          opacity: interpolate(frame, [TYPE_START - 2, TYPE_START + 2], [0, 1], CL),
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
type SceneComponent = React.FC<{ title: string; subtitle: string; duration: number }>;
const SCENE_COMPONENTS: readonly SceneComponent[] = [
  SceneOne,
  SceneTwo,
  SceneThree,
  SceneFour,
];

export const Ley34: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {/* Audio de voz: sin Sequence, se reproduce limpio desde el frame 0 */}
      <Audio src={staticFile("locucion.mp3")} />
      {AMBIENTE !== null ? (
        <Audio src={staticFile(AMBIENTE)} volume={0.12} loop />
      ) : null}

      <Background />

      {SCENES.map((scene, i) => {
        const Scene = SCENE_COMPONENTS[i] ?? SceneOne;
        const duration = scene.to - scene.from;
        return (
          <Sequence
            key={scene.title}
            from={scene.from}
            durationInFrames={duration}
            name={`Escena ${i + 1}`}
          >
            <Scene title={scene.title} subtitle={scene.subtitle} duration={duration} />
          </Sequence>
        );
      })}

      <Sequence
        from={VOZ_FRAMES}
        durationInFrames={LEY34_DURATION - VOZ_FRAMES}
        name="ClosingBrand"
      >
        <ClosingBrand />
      </Sequence>
    </AbsoluteFill>
  );
};
