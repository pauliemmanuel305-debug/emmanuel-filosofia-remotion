import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const AUDIO_VOZ = "ley36.mp3";
const VOZ_FRAMES = 900;
const CIERRE_FRAMES = 90;
export const LEY36_DURATION = 990;

const PAPEL = "#f3ead8";
const TINTA = "#1d1a17";
const ROJO = "#a8271c";
const VERDE = "#1f6b4a";
const OCRE = "#f2bf3d";
const SERIF = "Georgia, 'Times New Roman', serif";
const MANO = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";

const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const tween = (frame: number, desde: number, hasta: number, a = 0, b = 1) =>
  interpolate(frame, [desde, hasta], [a, b], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });

const useRebote = (delay: number, damping = 12, stiffness = 120) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness } });
};

// ---------- Papel y piezas comunes ----------

const Papel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PAPEL }}>
    <svg width="1080" height="1920">
      <filter id="grano">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="7" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="1080" height="1920" filter="url(#grano)" opacity="0.13" />
      {/* margen y renglones de cuaderno */}
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${150 + i * 80} Q540 ${146 + i * 80} 1080 ${151 + i * 80}`}
          stroke="#5b7a99"
          strokeWidth="2"
          fill="none"
          opacity="0.16"
        />
      ))}
      <path d="M78 0 Q84 960 76 1920" stroke={ROJO} strokeWidth="3" fill="none" opacity="0.35" />
    </svg>
  </AbsoluteFill>
);

const Lienzo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
    {children}
  </svg>
);

const trazo = {
  stroke: TINTA,
  strokeWidth: 10,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
};

/** Frase de la locución: entra palabra por palabra. */
const Frase: React.FC<{
  texto: string;
  inicio: number;
  paso?: number;
  top: number;
  size?: number;
  marcar?: string[];
}> = ({ texto, inicio, paso = 5, top, size = 66, marcar = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 90,
        right: 90,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: 18,
        rowGap: 8,
        fontFamily: SERIF,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.2,
        color: TINTA,
      }}
    >
      {texto.split(" ").map((palabra, i) => {
        const s = spring({
          frame: frame - inicio - i * paso,
          fps,
          config: { damping: 14, stiffness: 140 },
        });
        const limpia = palabra.replace(/[.,:]/g, "").toLowerCase();
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(s, [0, 0.6], [0, 1], CLAMP),
              translate: `0px ${(1 - s) * 40}px`,
              backgroundColor: marcar.includes(limpia) ? OCRE : PAPEL,
              padding: "0 8px",
              borderRadius: 8,
            }}
          >
            {palabra}
          </span>
        );
      })}
    </div>
  );
};

/** Figura de tinta. (x, y) = punto entre los pies. */
const Persona: React.FC<{ x: number; y: number; paso?: number; inclinacion?: number; brazo?: number }> = ({
  x,
  y,
  paso = 0,
  inclinacion = 0,
  brazo = 0,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${inclinacion})`}>
    <circle cx="0" cy="-285" r="52" {...trazo} fill={PAPEL} />
    <path d="M-4 -232 Q10 -170 0 -110" {...trazo} />
    <path d={`M0 -110 Q${-20 - paso} -60 ${-48 - paso} 0`} {...trazo} />
    <path d={`M0 -110 Q${22 + paso} -62 ${46 + paso} 0`} {...trazo} />
    <path d={`M0 -205 Q50 ${-190 - brazo / 2} 95 ${-180 - brazo}`} {...trazo} />
    <path d="M0 -205 Q-42 -175 -55 -128" {...trazo} />
  </g>
);

const Llave: React.FC<{ x: number; y: number; escala?: number; giro?: number }> = ({
  x,
  y,
  escala = 1,
  giro = 0,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>
    <circle cx="-55" cy="0" r="55" {...trazo} fill={OCRE} />
    <circle cx="-55" cy="0" r="18" {...trazo} fill={PAPEL} />
    <path d="M0 0 L125 3 M85 3 L85 45 M118 3 L120 36" {...trazo} strokeWidth={16} />
  </g>
);

// ---------- Tramo 1: la obsesión alimenta la carencia (0-243) ----------

const Tramo1: React.FC = () => {
  const frame = useCurrentFrame();
  const tension = tween(frame, 20, 170);
  const temblor = Math.sin(frame * 1.7) * tension * 6;

  // La llave se aleja: el hilo nunca llega
  const llaveX = tween(frame, 20, 220, 700, 830);
  const llaveY = tween(frame, 20, 220, 1000, 850) + Math.sin(frame / 14) * 10;
  const mano = { x: 325, y: 1290 };
  const punta = {
    x: tween(frame, 8, 190, 360, 670),
    y: tween(frame, 8, 190, 1260, 960),
  };
  const control = {
    x: (mano.x + punta.x) / 2 + (1 - tension) * 90,
    y: (mano.y + punta.y) / 2 + (1 - tension) * 260 + temblor,
  };
  const angulo = (Math.atan2(punta.y - control.y, punta.x - control.x) * 180) / Math.PI;
  const foco = tween(frame, 60, 225, 1300, 250);
  const poder = tween(frame, 110, 230, 1, 1.75);

  return (
    <AbsoluteFill>
      <Lienzo>
        <Persona x={230} y={1470} inclinacion={tension * 12} brazo={tension * 10} />
        <path d="M90 1478 Q300 1462 520 1480" {...trazo} />

        <defs>
          <radialGradient
            id="foco36"
            gradientUnits="userSpaceOnUse"
            cx={llaveX - 40}
            cy={llaveY + 40}
            r={foco}
          >
            <stop offset="0.6" stopColor={TINTA} stopOpacity="0" />
            <stop offset="1" stopColor={TINTA} stopOpacity="0.5" />
          </radialGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#foco36)" opacity={tween(frame, 60, 130)} />

        {[0, 1, 2].map((i) => {
          const onda = ((frame + i * 20) % 60) / 60;
          return (
            <circle
              key={i}
              cx={llaveX}
              cy={llaveY}
              r={100 + onda * 140 * poder}
              stroke={ROJO}
              strokeWidth="6"
              fill="none"
              opacity={(1 - onda) * tween(frame, 100, 150)}
            />
          );
        })}

        <path
          d={`M${mano.x} ${mano.y} Q${control.x} ${control.y} ${punta.x} ${punta.y}`}
          {...trazo}
          stroke={ROJO}
          strokeWidth={9}
        />
        <path
          d="M-34 -22 L4 0 L-34 22"
          {...trazo}
          stroke={ROJO}
          transform={`translate(${punta.x} ${punta.y}) rotate(${angulo})`}
        />
        <Llave x={llaveX} y={llaveY} escala={poder} giro={-18} />
      </Lienzo>

      <Frase texto="Obsesionarte con lo que no tienes" inicio={2} paso={7} top={210} marcar={["no", "tienes"]} />
      <Frase
        texto="solo le da poder a lo que te falta."
        inicio={118}
        paso={8}
        top={440}
        marcar={["poder", "falta"]}
      />
    </AbsoluteFill>
  );
};

// ---------- Tramo 2: el sello (243-450) ----------

const IMPACTO = 80;

const Tramo2: React.FC = () => {
  const frame = useCurrentFrame();
  const entrada = useRebote(4);
  const caida = useRebote(IMPACTO - 16, 9, 150);
  const subida = tween(frame, IMPACTO + 30, IMPACTO + 65);
  const selloY = interpolate(caida, [0, 1], [-300, 1180]) - subida * 1500;
  const golpe = frame - IMPACTO;
  const sacudida = golpe >= 0 && golpe < 18 ? Math.sin(golpe * 2.4) * (18 - golpe) : 0;

  return (
    <AbsoluteFill style={{ translate: `0px ${sacudida}px` }}>
      <Lienzo>
        {/* ficha de cuaderno con el objeto */}
        <g transform={`translate(0 ${(1 - entrada) * 900}) rotate(-2 540 1150)`}>
          <path d="M175 840 L900 828 L915 1470 L168 1482 Z" {...trazo} fill="#fbf6ea" />
          <Llave x={520} y={1080} escala={1.5} giro={-18} />
          <path d="M410 815 L660 805 L668 868 L416 878 Z" fill={OCRE} opacity="0.75" />
        </g>

        {/* marca de tinta que deja el sello */}
        {golpe >= 0 && (
          <g transform="translate(540 1255) rotate(-9)">
            <rect x="-335" y="-85" width="670" height="170" rx="18" stroke={ROJO} strokeWidth="14" fill="none" />
            <rect x="-315" y="-66" width="630" height="132" rx="10" stroke={ROJO} strokeWidth="4" fill="none" />
            <text textAnchor="middle" y="24" fontFamily={SERIF} fontWeight="700" fontSize="66" fill={ROJO}>
              FUERA DE ALCANCE
            </text>
          </g>
        )}

        {golpe >= 0 &&
          Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const d = tween(golpe, 0, 14, 0, 1);
            return (
              <circle
                key={i}
                cx={540 + Math.cos(a) * (340 + d * (60 + (i % 3) * 35))}
                cy={1255 + Math.sin(a) * (100 + d * (50 + (i % 4) * 20))}
                r={6 + (i % 4) * 3}
                fill={ROJO}
                opacity={d}
              />
            );
          })}

        {/* sello de madera */}
        <g transform={`translate(540 ${selloY})`}>
          <path d="M-70 -300 Q0 -350 70 -300 Q62 -230 34 -200 L40 -70 L-40 -70 L-34 -200 Q-62 -230 -70 -300 Z" {...trazo} fill="#8a5a32" />
          <path d="M-320 -70 L320 -70 L335 55 L-335 55 Z" {...trazo} fill="#a9713f" />
          <path d="M-335 55 L335 55 L335 82 L-335 82 Z" {...trazo} fill={ROJO} />
        </g>
      </Lienzo>

      <Frase texto="Ley 36:" inicio={3} paso={6} top={220} size={130} marcar={["36"]} />
      <Frase
        texto="Desdeña las cosas que no puedes tener."
        inicio={55}
        paso={9}
        top={440}
        size={74}
        marcar={["desdeña"]}
      />
    </AbsoluteFill>
  );
};

// ---------- Tramo 3: chocar contra el muro desgasta (450-675) ----------

const CHOQUES = [32, 82, 132];

const Tramo3: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(
    frame,
    [0, 32, 56, 82, 106, 132, 165, 200],
    [200, 560, 330, 560, 340, 560, 420, 400],
    CLAMP,
  );
  const energia = interpolate(frame, [32, 42, 82, 92, 132, 142, 165, 205], [100, 70, 70, 42, 42, 18, 18, 8], CLAMP);
  const choque = CHOQUES.find((c) => frame >= c && frame < c + 12);
  const sacudida = choque === undefined ? 0 : Math.sin((frame - choque) * 2.6) * (12 - (frame - choque)) * 2;
  const cansancio = tween(frame, 135, 190);

  return (
    <AbsoluteFill>
      <Lienzo>
        {/* medidor de energía */}
        <text x="140" y="730" fontFamily={MANO} fontSize="48" fontWeight="700" fill={TINTA}>
          tu energía: {Math.round(energia)}%
        </text>
        <path d="M138 758 L942 752 L945 838 L135 844 Z" {...trazo} fill="#fbf6ea" />
        <rect x="150" y="768" width={(780 * energia) / 100} height="62" fill={energia > 50 ? VERDE : ROJO} />

        {/* muro y reja */}
        <g transform={`translate(${sacudida} 0)`}>
          {Array.from({ length: 11 }, (_, fila) =>
            [0, 1].map((col) => (
              <path
                key={`${fila}-${col}`}
                d={`M${680 + col * 85 - (fila % 2) * 20} ${930 + fila * 52} h80 v46 h-80 Z`}
                {...trazo}
                strokeWidth={6}
                fill="#c4674a"
              />
            )),
          )}
          {[690, 750, 810].map((bx) => (
            <path key={bx} d={`M${bx} 930 V885 l-10 14 m10 -14 l10 14`} {...trazo} />
          ))}
        </g>
        <Llave x={935} y={1060 + Math.sin(frame / 12) * 14} escala={0.75} giro={-18} />

        <path d="M90 1508 Q540 1494 1000 1510" {...trazo} />
        <Persona
          x={x}
          y={1502}
          paso={frame < 140 ? Math.sin(frame / 2.5) * 26 : 0}
          inclinacion={cansancio * 24}
          brazo={(1 - cansancio) * 40 - cansancio * 110}
        />

        {CHOQUES.map((c) => {
          const t = frame - c;
          if (t < 0 || t > 16) return null;
          const r = tween(t, 0, 10, 20, 90);
          return (
            <g key={c} transform="translate(668 1300)" opacity={1 - t / 16}>
              {[120, 160, 200, 240].map((g) => (
                <path key={g} d={`M${r * 0.6} 0 L${r * 1.4} 0`} {...trazo} stroke={ROJO} transform={`rotate(${g})`} />
              ))}
            </g>
          );
        })}
      </Lienzo>

      <Frase texto="Quejarte," inicio={CHOQUES[0] - 24} top={200} size={88} />
      <Frase texto="envidiar" inicio={CHOQUES[1] - 24} top={315} size={88} />
      <Frase texto="o perseguir" inicio={CHOQUES[2] - 30} top={430} size={88} />
      <Frase texto="lo que está fuera de tu alcance" inicio={118} paso={4} top={560} size={50} />
      <Frase texto="te desgasta." inicio={172} paso={8} top={1555} size={92} marcar={["desgasta"]} />
    </AbsoluteFill>
  );
};

// ---------- Tramo 4: soltar el ruido y reenfocar (675-900) ----------

const RUIDO = ["quejas", "envidia", "comparación", "¿y si...?", "ansiedad", "lo ajeno"];

const Tramo4: React.FC = () => {
  const frame = useCurrentFrame();
  const giro = useRebote(70, 16, 40);
  const lejos = tween(frame, 0, 65);
  const silencio = tween(frame, 45, 135);
  const fuerza = tween(frame, 125, 195, 8, 100);

  return (
    <AbsoluteFill>
      <Lienzo>
        {/* lo inalcanzable queda atrás */}
        <g opacity={interpolate(lejos, [0, 1], [1, 0.2], CLAMP)}>
          <Llave x={540 + lejos * 370} y={1000 - lejos * 250} escala={1.2 - lejos * 0.85} giro={-18} />
        </g>

        {/* ruido lateral que se apaga */}
        {RUIDO.map((palabra, i) => {
          const izq = i % 2 === 0;
          const px = (izq ? 200 : 880) + (izq ? -1 : 1) * silencio * 50;
          const py = 840 + Math.floor(i / 2) * 200 + Math.sin(frame / 5 + i) * 14 * (1 - silencio);
          return (
            <g key={palabra} transform={`translate(${px} ${py})`} opacity={1 - silencio * 0.93}>
              <path d="M-105 30 q30 -55 55 -8 t55 -5 t55 6 t45 -20" {...trazo} strokeWidth={5} />
              <text textAnchor="middle" y="-10" fontFamily={MANO} fontSize="42" fontWeight="700" fill={TINTA}>
                {palabra}
              </text>
            </g>
          );
        })}

        {/* eje firme y brújula que se reenfoca */}
        <path d="M540 820 Q536 1100 541 1510" {...trazo} strokeWidth={18} />
        <path d="M430 1512 Q540 1496 660 1512" {...trazo} strokeWidth={18} />
        <g transform="translate(540 1110)">
          <circle r="190" {...trazo} fill="#fbf6ea" />
          <circle
            r={215 + Math.sin(frame / 12) * 6}
            fill="none"
            stroke={VERDE}
            strokeWidth="10"
            strokeDasharray="1351"
            strokeDashoffset={1351 * (1 - tween(frame, 120, 195))}
            transform="rotate(-90)"
            opacity={frame > 120 ? 1 : 0}
          />
          <g transform={`rotate(${interpolate(giro, [0, 1], [115, 0])})`}>
            <path d="M0 -155 L34 10 L-34 10 Z" {...trazo} strokeWidth={7} fill={VERDE} />
            <path d="M0 140 L34 10 L-34 10 Z" {...trazo} strokeWidth={7} fill={PAPEL} />
          </g>
          <circle r="18" fill={TINTA} />
        </g>

        <g opacity={tween(frame, 115, 135)}>
          <rect x="240" y="1545" width="600" height="34" rx="17" {...trazo} strokeWidth={6} />
          <rect x="246" y="1550" width={(588 * fuerza) / 100} height="24" rx="12" fill={VERDE} />
        </g>
      </Lienzo>

      <Frase texto="Tomar distancia con calma," inicio={3} paso={7} top={210} />
      <Frase texto="soltar el ruido" inicio={48} paso={7} top={385} marcar={["ruido"]} />
      <Frase texto="y enfocar lo que sí controlas" inicio={85} paso={6} top={500} marcar={["sí", "controlas"]} />
      <Frase texto="recupera tu fuerza." inicio={145} paso={8} top={1610} size={70} marcar={["fuerza"]} />
    </AbsoluteFill>
  );
};

// ---------- Cierre (900-990) ----------

const FIRMA = "Emmanuel con su filosofía";

const ClosingBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const entrada = useRebote(0, 15, 100);
  const divisor = tween(frame, 8, 30);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 56,
          fontWeight: 700,
          color: TINTA,
          textAlign: "center",
          padding: "0 70px",
          opacity: interpolate(frame, [0, 15], [0, 1], CLAMP),
          translate: `0px ${(1 - entrada) * 60}px`,
        }}
      >
        Reflexiona y crece cada día 🌱
      </div>
      <svg width="600" height="60" style={{ margin: "30px 0" }}>
        <path
          d="M20 32 Q160 18 300 30 T580 28"
          {...trazo}
          stroke={ROJO}
          strokeWidth={6}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - divisor}
          opacity={divisor > 0 ? 1 : 0}
        />
      </svg>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 46,
          paddingLeft: 60,
          paddingRight: 60,
          whiteSpace: "nowrap",
          color: TINTA,
        }}
      >
        {Array.from(FIRMA).map((letra, i) => (
          <span
            key={i}
            style={{
              whiteSpace: "pre",
              // última letra completa en el frame local 40 (global 940)
              opacity: interpolate(frame, [12 + i, 16 + i], [0, 1], CLAMP),
            }}
          >
            {letra}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Composición ----------

export const Ley36: React.FC = () => (
  <AbsoluteFill>
    <Papel />
    <Sequence from={0} durationInFrames={243}>
      <Tramo1 />
    </Sequence>
    <Sequence from={243} durationInFrames={207}>
      <Tramo2 />
    </Sequence>
    <Sequence from={450} durationInFrames={225}>
      <Tramo3 />
    </Sequence>
    <Sequence from={675} durationInFrames={VOZ_FRAMES - 675}>
      <Tramo4 />
    </Sequence>
    <Sequence from={VOZ_FRAMES} durationInFrames={CIERRE_FRAMES}>
      <ClosingBrand />
    </Sequence>
    <Audio src={staticFile("six.mp3")} />
  </AbsoluteFill>
);
