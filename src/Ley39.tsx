import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const AUDIO_VOZ = "locucionley39.mp3";
const FPS = 30;
const VOZ_FRAMES = 1404; // 46.80 s
const RESPIRO_FINAL_FRAMES = 45;
export const LEY39_DURATION = 1449; // VOZ_FRAMES + RESPIRO_FINAL_FRAMES

// Límites de escena (frames), tomados de tu guion
const E2 = 204;
const E3 = 383;
const E4 = 688;
const E5 = 1057;
const E6 = 1253;
const FIRMA = 1344;

// PEGA AQUÍ TU .SRT REAL (solo hasta 41.76 s; el cierre se anima aparte).
// Las frases con "..." están incompletas hasta que lo pegues.
const SRT = `
1
00:00:00,000 --> 00:00:06,800
Cuando todo está en calma, cualquiera puede leer tus movimientos y anticiparse a tu siguiente paso.

2
00:00:06,800 --> 00:00:12,760
Ahí está la ley 39. Revuelve las aguas para que nadie pueda pescar.

3
00:00:12,760 --> 00:00:22,920
No se trata de crear caos sin sentido ni de destruir tu propio barco, sino de introducir ambigüedad calculada...

4
00:00:22,920 --> 00:00:35,240
Si cada gesto es predecible... Si cambias el ritmo... pierden el control del tablero.

5
00:00:35,240 --> 00:00:41,760
La calma aparente sirve para observar, pero la imprevisibilidad medida protege tu terreno.
`;

const aSegundos = (t: string) => {
  const [h, m, s] = t.trim().replace(",", ".").split(":").map(Number);
  return h * 3600 + m * 60 + s;
};

const CUES = SRT.trim()
  .split(/\r?\n\s*\r?\n/)
  .map((bloque) => {
    const lineas = bloque.trim().split(/\r?\n/);
    const i = lineas.findIndex((l) => l.includes("-->"));
    const [ini, fin] = lineas[i].split("-->");
    return {
      // ceil: el subtítulo nunca asoma antes de su tiempo
      from: Math.ceil(aSegundos(ini) * FPS - 1e-6),
      to: Math.ceil(aSegundos(fin) * FPS - 1e-6),
      texto: lineas.slice(i + 1).join(" "),
    };
  });

const ORO = "#E5B84B";
const ORO_CLARO = "#F2CE6B";
const FUENTE = "Georgia, 'Times New Roman', serif";

const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const Lienzo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" fill="none">
    {children}
  </svg>
);

// Fundido de entrada y salida de cada fondo
const Escena: React.FC<{ duracion: number; children: React.ReactNode }> = ({
  duracion,
  children,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 12, duracion - 10, duracion],
    [0, 1, 1, 0],
    CLAMP,
  );
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

const onda = (
  y: number,
  amplitud: number,
  fase: number,
  periodo = 340,
) => {
  let d = "";
  for (let x = -20; x <= 1100; x += 20) {
    const dy =
      Math.sin((x / periodo) * Math.PI * 2 + fase) * amplitud +
      Math.sin((x / (periodo * 0.43)) * Math.PI * 2 - fase * 1.6) *
        amplitud *
        0.35;
    d += `${x === -20 ? "M" : "L"} ${x} ${(y + dy).toFixed(1)} `;
  }
  return d;
};

// Escena 1: líneas de lectura / predicción que se tensan
const Lectura: React.FC = () => {
  const frame = useCurrentFrame();
  const tension = interpolate(frame, [20, E2 - 20], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const barrido = (frame * 3) % 360;

  return (
    <Lienzo>
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={onda(330 + i * 110, 55 * (1 - tension), frame * 0.04 + i, 700)}
          stroke={ORO}
          strokeWidth={2 + tension * 2}
          opacity={0.14 + tension * 0.1}
        />
      ))}
      {[140, 260, 380].map((r) => (
        <circle
          key={r}
          cx={540}
          cy={770}
          r={r}
          stroke={ORO}
          strokeWidth={2}
          opacity={0.16}
        />
      ))}
      <line
        x1={540}
        y1={770}
        x2={540}
        y2={390}
        stroke={ORO_CLARO}
        strokeWidth={5}
        opacity={0.25}
        transform={`rotate(${barrido} 540 770)`}
      />
    </Lienzo>
  );
};

// Escena 2: título + aguas agitándose
const Aguas: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = spring({ frame, fps, config: { damping: 13, mass: 0.8 } });
  const agitacion = interpolate(frame, [0, 90], [15, 75], CLAMP);

  return (
    <>
      <Lienzo>
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={onda(
              880 + i * 85,
              agitacion,
              frame * (i % 2 ? 0.16 : -0.13) + i * 0.8,
            )}
            stroke={ORO}
            strokeWidth={3}
            opacity={0.12 + (i % 3) * 0.04}
          />
        ))}
      </Lienzo>
      <div
        style={{
          position: "absolute",
          top: 520,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: FUENTE,
          fontSize: 190,
          fontWeight: 700,
          whiteSpace: "nowrap",
          color: ORO_CLARO,
          opacity: interpolate(entrada, [0, 1], [0, 1], CLAMP),
          transform: `scale(${0.75 + entrada * 0.25})`,
          textShadow: "0 0 40px rgba(229,184,75,0.35)",
        }}
      >
        LEY 39
      </div>
    </>
  );
};

// Escena 3: barco estable, ambigüedad alrededor
const Barco: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Lienzo>
      <g
        stroke={ORO}
        strokeWidth={5}
        strokeLinejoin="round"
        opacity={0.25}
      >
        <path d="M 270 830 L 810 830 L 720 960 L 360 960 Z" />
        <line x1={540} y1={830} x2={540} y2={390} />
        <path d="M 560 420 L 780 780 L 560 780 Z" />
        <path d="M 520 480 L 340 780 L 520 780 Z" />
      </g>
      {Array.from({ length: 4 }, (_, i) => {
        const r = 440 + i * 75;
        let d = "";
        for (let a = 0; a <= 360; a += 4) {
          const rad = (a * Math.PI) / 180;
          const radio =
            r + Math.sin(rad * (7 + i) + frame * 0.09 * (i % 2 ? 1 : -1)) * 26;
          const x = 540 + Math.cos(rad) * radio * 0.95;
          const y = 760 + Math.sin(rad) * radio * 1.25;
          d += `${a === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
        }
        return (
          <path
            key={i}
            d={d}
            stroke={ORO}
            strokeWidth={3}
            opacity={0.22 - i * 0.03}
          />
        );
      })}
    </Lienzo>
  );
};

// Escena 4: tablero con piezas que cambian de ritmo
type Casilla = [number, number];

const RUTAS: { pieza: string; ruta: Casilla[] }[] = [
  { pieza: "♜", ruta: [[0, 0], [0, 3], [2, 3], [2, 1], [4, 1], [4, 4]] },
  { pieza: "♞", ruta: [[1, 5], [2, 3], [4, 4], [3, 2], [5, 3], [4, 5]] },
  { pieza: "♝", ruta: [[5, 0], [3, 2], [4, 3], [2, 5], [0, 3], [1, 2]] },
  { pieza: "♛", ruta: [[3, 5], [3, 3], [1, 3], [1, 1], [3, 1], [5, 3]] },
];

// Ritmo lento y previsible; después, saltos cada vez más irregulares
const SALTOS = [0, 45, 90, 135, 180, 205, 222, 260, 274, 300, 340];

const Tablero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const paso = SALTOS.filter((s) => s <= frame).length - 1;
  const avance = spring({
    frame: frame - SALTOS[paso],
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  const lado = 140;
  const x0 = 120;
  const y0 = 340;

  return (
    <Lienzo>
      {Array.from({ length: 36 }, (_, i) => {
        const c = i % 6;
        const f = Math.floor(i / 6);
        const activa = (c * 5 + f * 3 + paso * 7) % 11 === 0;
        return (
          <rect
            key={i}
            x={x0 + c * lado}
            y={y0 + f * lado}
            width={lado}
            height={lado}
            stroke={ORO}
            strokeOpacity={0.2}
            fill={ORO}
            fillOpacity={activa ? 0.2 : (c + f) % 2 ? 0.07 : 0}
          />
        );
      })}
      {RUTAS.map(({ pieza, ruta }) => {
        const desde = ruta[Math.max(paso - 1, 0) % ruta.length];
        const hasta = ruta[paso % ruta.length];
        const c = interpolate(avance, [0, 1], [desde[0], hasta[0]]);
        const f = interpolate(avance, [0, 1], [desde[1], hasta[1]]);
        return (
          <text
            key={pieza}
            x={x0 + (c + 0.5) * lado}
            y={y0 + (f + 0.5) * lado}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={100}
            fill={ORO}
            opacity={0.25}
          >
            {pieza}
          </text>
        );
      })}
    </Lienzo>
  );
};

// Escena 5: marco territorial con pulso controlado
const Territorio: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dibujo = interpolate(frame, [0, 60], [1, 0], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const pulso = (frame % 45) / 45;
  const entrada = spring({ frame, fps, config: { damping: 200 } });

  return (
    <Lienzo>
      {[0, 1].map((i) => (
        <rect
          key={i}
          x={70 + i * 28}
          y={250 + i * 28}
          width={940 - i * 56}
          height={1350 - i * 56}
          stroke={ORO}
          strokeWidth={i === 0 ? 5 : 2}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={dibujo}
          opacity={0.25}
        />
      ))}
      <rect
        x={160 - pulso * 60}
        y={480 - pulso * 60}
        width={760 + pulso * 120}
        height={560 + pulso * 120}
        rx={20}
        stroke={ORO_CLARO}
        strokeWidth={3}
        opacity={(1 - pulso) * 0.25 * entrada}
      />
      <path
        d="M 540 560 L 700 620 V 790 C 700 890 630 950 540 990 C 450 950 380 890 380 790 V 620 Z"
        stroke={ORO}
        strokeWidth={5}
        opacity={0.22 * entrada}
      />
    </Lienzo>
  );
};

const Subtitulos: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cue = CUES.find(
    (c) => frame >= c.from && frame < Math.min(c.to, E6),
  );
  if (!cue) {
    return null;
  }
  const local = frame - cue.from;
  const entrada = spring({
    frame: local,
    fps,
    config: { damping: 200 },
    durationInFrames: 12,
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 1210,
        textAlign: "center",
        fontFamily: FUENTE,
        fontSize: cue.texto.length > 90 ? 54 : 62,
        fontWeight: 700,
        lineHeight: 1.32,
        color: ORO_CLARO,
        textShadow: "0 3px 18px #000, 0 0 6px #000",
        opacity: entrada,
        transform: `translateY(${(1 - entrada) * 24}px)`,
      }}
    >
      {cue.texto}
    </div>
  );
};

const Cierre: React.FC = () => {
  const frame = useCurrentFrame(); // 0 = frame 1253
  const { fps } = useVideoConfig();
  const inicioFirma = FIRMA - E6;
  const entrada = spring({ frame, fps, config: { damping: 200 } });
  const firma = "Emmanuel con su filosofía";

  const base: React.CSSProperties = {
    position: "absolute",
    left: 60,
    right: 60,
    textAlign: "center",
    fontFamily: FUENTE,
    color: ORO_CLARO,
  };

  return (
    <AbsoluteFill>
      {frame < inicioFirma ? (
        <div
          style={{
            ...base,
            top: 860,
            fontSize: 62,
            fontWeight: 700,
            lineHeight: 1.35,
            opacity: entrada,
            transform: `translateY(${(1 - entrada) * 30}px)`,
          }}
        >
          Reflexiona y crece cada día 🌱
        </div>
      ) : (
        <div
          style={{
            ...base,
            top: 920,
            fontSize: 46,
            whiteSpace: "nowrap",
          }}
        >
          {Array.from(firma).map((letra, i) => (
            <span
              key={i}
              style={{
                opacity: interpolate(
                  frame - inicioFirma - i * 1.8,
                  [0, 8],
                  [0, 1],
                  CLAMP,
                ),
              }}
            >
              {letra}
            </span>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

const VinetaYGrano: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.75) 100%)",
        }}
      />
      <svg width="100%" height="100%" style={{ opacity: 0.05 }}>
        <filter id="grano-ley39">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={0.85}
            numOctaves={2}
            seed={Math.floor(frame / 2) % 50}
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grano-ley39)" />
      </svg>
    </AbsoluteFill>
  );
};

const FONDOS: { from: number; to: number; Fondo: React.FC }[] = [
  { from: 0, to: E2, Fondo: Lectura },
  { from: E2, to: E3, Fondo: Aguas },
  { from: E3, to: E4, Fondo: Barco },
  { from: E4, to: E5, Fondo: Tablero },
  { from: E5, to: E6, Fondo: Territorio },
];

export const Ley39: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#080808" }}>
      <Audio src={staticFile("locucionley39.mp3")} />

      {FONDOS.map(({ from, to, Fondo }) => (
        <Sequence key={from} from={from} durationInFrames={to - from}>
          <Escena duracion={to - from}>
            <Fondo />
          </Escena>
        </Sequence>
      ))}

      <Sequence from={E6} durationInFrames={LEY39_DURATION - E6}>
        <Cierre />
      </Sequence>

      <VinetaYGrano />
      <Subtitulos />
    </AbsoluteFill>
  );
};

// Comprobación de coherencia de la duración
if (VOZ_FRAMES + RESPIRO_FINAL_FRAMES !== LEY39_DURATION) {
  throw new Error("Ley39: la duración no coincide con voz + respiro");
}
