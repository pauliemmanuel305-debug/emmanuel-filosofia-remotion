import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const AUDIO_VOZ = "ley37.mp3";
// Cambios de escena, tomados de las pausas reales de la locución (30 FPS).
// El último número es el final de la voz: ajusta aquí y todo se reacomoda.
const CORTES = [0, 400, 801, 1272, 1646, 1959, 2112];
const VOZ_FRAMES = CORTES[CORTES.length - 1];
const CIERRE_FRAMES = 90;
export const LEY37_DURATION = VOZ_FRAMES + CIERRE_FRAMES;

// Paleta de cuaderno: papel cálido, tinta y acentos
const PAPEL = "#F3E9D7";
const HOJA = "#FFFaf0";
const TINTA = "#231C17";
const ROJO = "#A8392B";
const OCRE = "#D99A2B";
const VERDE = "#2F6B57";
const GRIS = "#A8A39B";

const SERIF = 'Georgia, "Times New Roman", serif';
const MANO = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

// ---------- Utilidades ----------

// Cada animación está diseñada en sus propios frames. Este factor la estira o
// comprime para que ocupe exactamente lo que dura la escena en la voz.
const Ritmo = React.createContext(1);
const useReloj = () => useCurrentFrame() * React.useContext(Ritmo);

const tramo = (
  frame: number,
  entrada: number[],
  salida: number[],
  easing: (t: number) => number = Easing.inOut(Easing.cubic),
) =>
  interpolate(frame, entrada, salida, {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

const useResorte = (delay: number, damping = 14, stiffness = 90) => {
  const frame = useReloj();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness } });
};

// Línea de tinta que se dibuja sola
const Trazo: React.FC<{
  d: string;
  p: number;
  color?: string;
  ancho?: number;
  fill?: string;
}> = ({ d, p, color = TINTA, ancho = 7, fill = "none" }) => (
  <path
    d={d}
    pathLength={1}
    stroke={color}
    strokeWidth={ancho}
    strokeLinecap="round"
    strokeLinejoin="round"
    fill={fill}
    strokeDasharray="1 1"
    strokeDashoffset={1 - p}
    opacity={p <= 0.02 ? 0 : 1}
  />
);

const Texto: React.FC<
  React.SVGProps<SVGTextElement> & { tam?: number; mano?: boolean }
> = ({ tam = 44, mano = false, children, ...props }) => (
  <text
    textAnchor="middle"
    fontFamily={mano ? MANO : SERIF}
    fontSize={tam}
    fontWeight={700}
    fill={TINTA}
    {...props}
  >
    {children}
  </text>
);

const Lienzo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    width={1080}
    height={1920}
    viewBox="0 0 1080 1920"
    style={{ position: "absolute", left: 0, top: 0 }}
  >
    {children}
  </svg>
);

const Papel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PAPEL }}>
    <svg width={1080} height={1920}>
      <filter id="grano">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves={3}
          seed={37}
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={1080} height={1920} filter="url(#grano)" opacity={0.11} />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          x1={0}
          x2={1080}
          y1={120 + i * 76}
          y2={120 + i * 76}
          stroke="#6B8299"
          strokeOpacity={0.13}
          strokeWidth={2}
        />
      ))}
      <line x1={76} x2={76} y1={0} y2={1920} stroke={ROJO} strokeOpacity={0.25} strokeWidth={3} />
    </svg>
  </AbsoluteFill>
);

// Título arriba y frases clave abajo, dentro de la zona segura de TikTok / Shorts
const Escena: React.FC<{
  duracion: number;
  etiqueta: string;
  titulo: string;
  frases: { desde: number; texto: string }[];
  children: React.ReactNode;
}> = ({ duracion, etiqueta, titulo, frases, children }) => {
  const frame = useReloj();
  const entrada = useResorte(0, 16);
  const indice = frases.reduce((acc, f, i) => (frame >= f.desde ? i : acc), 0);
  const frase = frases[indice];
  const fraseIn = useResorte(frase.desde, 15, 120);

  return (
    <AbsoluteFill
      style={{ opacity: tramo(frame, [0, 10, duracion - 10, duracion], [0, 1, 1, 0]) }}
    >
      <AbsoluteFill style={{ scale: "1.08", transformOrigin: "540px 960px" }}>
        {children}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 190,
          left: 100,
          right: 100,
          textAlign: "center",
          fontFamily: SERIF,
          color: TINTA,
          opacity: tramo(frame, [0, 18], [0, 1]),
          translate: `0px ${(1 - entrada) * 50}px`,
        }}
      >
        <div style={{ fontFamily: MANO, fontSize: 40, color: ROJO }}>{etiqueta}</div>
        <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1.08, marginTop: 8 }}>
          {titulo}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1470,
          left: 100,
          right: 140,
          textAlign: "center",
          fontFamily: SERIF,
          fontSize: 60,
          fontWeight: 700,
          lineHeight: 1.22,
          color: TINTA,
          opacity: tramo(frame, [frase.desde, frase.desde + 12], [0, 1]),
          translate: `0px ${(1 - fraseIn) * 34}px`,
        }}
      >
        {frase.texto}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Tramo 1: el ruido tapa la nota ----------

const onda = (y: number, amp: number, fase: number, hueco: number) =>
  Array.from({ length: 61 }, (_, i) => {
    const x = i * 18;
    const cerca = Math.exp(-(((x - 540) / 230) ** 2));
    const lado = y < 1000 ? -1 : 1;
    const yy =
      y +
      Math.sin(x / 47 + fase) * amp +
      Math.sin(x / 19 - fase * 1.7) * amp * 0.35 +
      lado * hueco * cerca;
    return `${i === 0 ? "M" : "L"} ${x} ${yy.toFixed(1)}`;
  }).join(" ");

const Ruido: React.FC = () => {
  const frame = useReloj();
  const nota = useResorte(8);
  const sube = tramo(frame, [50, 300], [0, 1]);
  const foco = tramo(frame, [330, 540], [0, 1]);
  const parpadeo = frame > 330 && frame < 420 ? 0.55 + 0.45 * Math.sin(frame * 0.9) : 1;
  const ecos = ["¡Mira esto!", "URGENTE", "nuevo", "¡Yo primero!", "oferta", "viral"];

  return (
    <Lienzo>
      <polygon
        points={`490,500 590,500 ${590 + 300 * foco},1340 ${490 - 300 * foco},1340`}
        fill={OCRE}
        opacity={foco * 0.38 * parpadeo}
      />
      <g transform={`translate(540 1000) rotate(${-3 + Math.sin(frame / 40) * 2}) scale(${nota * (1 + foco * 0.16)})`}>
        <rect x={-190} y={-140} width={380} height={280} rx={12} fill={HOJA} stroke={TINTA} strokeWidth={6} />
        <Texto y={-55} tam={46} mano>Tu buen trabajo</Texto>
        {[0, 1, 2].map((i) => (
          <Trazo
            key={i}
            d={`M -140 ${i * 46} q 70 -10 140 0 t ${i === 2 ? 60 : 140} 0`}
            p={tramo(frame, [30 + i * 22, 60 + i * 22], [0, 1])}
            ancho={5}
          />
        ))}
      </g>
      {Array.from({ length: 9 }, (_, i) => {
        const y = 690 + i * 62;
        const aparece = tramo(frame, [50 + i * 18, 110 + i * 18], [0, 1]);
        return (
          <path
            key={i}
            d={onda(y, 8 + 38 * sube, frame / 9 + i * 1.3, foco * 130)}
            stroke={i % 4 === 0 ? ROJO : TINTA}
            strokeWidth={i % 3 === 0 ? 9 : 5}
            strokeLinecap="round"
            fill="none"
            opacity={aparece * (0.75 - foco * 0.3)}
          />
        );
      })}
      {ecos.map((eco, i) => {
        const izq = i % 2 === 0;
        const x = izq ? 230 : 830;
        const y = 640 + i * 130;
        return (
          <g
            key={eco}
            transform={`translate(${x + (izq ? -1 : 1) * foco * 90 + Math.sin(frame / 14 + i) * 24} ${y}) rotate(${izq ? -9 : 8})`}
            opacity={tramo(frame, [100 + i * 34, 118 + i * 34], [0, 1]) * (1 - foco * 0.6)}
          >
            <rect x={-150} y={-52} width={300} height={76} fill={PAPEL} stroke={ROJO} strokeWidth={4} />
            <Texto tam={40} fill={ROJO}>{eco}</Texto>
          </g>
        );
      })}
    </Lienzo>
  );
};

// ---------- Tramo 2: se abre el telón ----------

const Telon: React.FC = () => {
  const frame = useReloj();
  const abre = useResorte(55, 22, 25);
  const forma = useResorte(330, 16, 40);
  const marco = tramo(frame, [190, 290], [0, 1]);
  const gritoVisible = tramo(frame, [180, 195, 315, 335], [0, 1, 1, 0]);
  const tacha = tramo(frame, [260, 290], [0, 1]);
  const temblor = frame < 260 ? Math.sin(frame * 2.3) * 10 : 0;

  // Un garabato que se ordena hasta formar una estrella
  const puntos = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 180 : 78;
    const xi = (random(`x${i}`) - 0.5) * 440;
    const yi = (random(`y${i}`) - 0.5) * 420;
    const x = xi + (Math.cos(a) * r - xi) * forma;
    const y = yi + (Math.sin(a) * r - yi) * forma;
    return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");

  const cortina = (lado: -1 | 1) => {
    const borde = 540 + lado * abre * 330;
    const fuera = 540 + lado * 440;
    const vaiven = Math.sin(frame / 18 + lado) * 14;
    return (
      <g>
        <path
          d={`M ${fuera} 600 L ${borde} 600 Q ${borde + lado * 50 + vaiven} 980 ${borde + vaiven} 1360 L ${fuera} 1360 Z`}
          fill={ROJO}
          stroke={TINTA}
          strokeWidth={6}
        />
        {[0.3, 0.6, 0.85].map((k) => {
          const x = borde + (fuera - borde) * k;
          return (
            <path
              key={k}
              d={`M ${x} 620 Q ${x + vaiven * 2} 990 ${x} 1340`}
              stroke="#6E2018"
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  };

  return (
    <Lienzo>
      <defs>
        <radialGradient id="calida">
          <stop offset="0%" stopColor="#FFD978" />
          <stop offset="100%" stopColor="#FFD978" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={100} y={600} width={880} height={760} fill={HOJA} />
      <circle cx={540} cy={960} r={300 + abre * 180 + Math.sin(frame / 20) * 18} fill="url(#calida)" />
      <g opacity={gritoVisible} transform={`translate(${540 + temblor} 1000)`}>
        <Texto tam={96} fill={GRIS}>¡GRITAR!</Texto>
        <Trazo d="M -240 -15 Q 0 -55 240 -45" p={tacha} color={ROJO} ancho={18} />
      </g>
      <g
        opacity={tramo(frame, [325, 345], [0, 1])}
        transform={`translate(540 960) scale(${1 + Math.sin(frame / 22) * 0.035})`}
      >
        <path d={`${puntos} Z`} fill={OCRE} fillOpacity={forma} stroke={TINTA} strokeWidth={9} strokeLinejoin="round" />
      </g>
      <Trazo d="M 250 700 H 830 V 1240 H 250 Z" p={marco} ancho={8} />
      <g opacity={tramo(frame, [400, 425], [0, 1])}>
        <Texto x={540} y={1215} tam={46} mano>forma + memoria</Texto>
      </g>
      {cortina(-1)}
      {cortina(1)}
      <path
        d="M 90 560 H 990 V 630 Q 915 690 840 630 Q 765 690 690 630 Q 615 690 540 630 Q 465 690 390 630 Q 315 690 240 630 Q 165 690 90 630 Z"
        fill={ROJO}
        stroke={TINTA}
        strokeWidth={6}
      />
      <rect x={80} y={1360} width={920} height={34} fill={TINTA} />
    </Lienzo>
  );
};

// ---------- Tramo 3: borrador plano vs. prototipo vivo ----------

const Comparativa: React.FC = () => {
  const frame = useReloj();
  const izq = useResorte(5);
  const der = useResorte(20);
  const relieve = useResorte(140, 12, 70);
  const protagonista = tramo(frame, [500, 620], [0, 1]);
  const color = tramo(frame, [170, 230], [0, 1]);
  const flota = Math.sin(frame / 16) * 12 * relieve;
  const toque = tramo((frame - 450) % 60, [0, 8, 18], [1, 0.88, 1]);
  const claves = [
    { t: "Contraste", en: 190 },
    { t: "Ritmo", en: 320 },
    { t: "Propósito", en: 440 },
  ];

  return (
    <Lienzo>
      <g transform={`translate(${290 - (1 - izq) * 500} 940)`} opacity={1 - protagonista * 0.55}>
        <rect x={-180} y={-270} width={360} height={540} fill="#D9D6D0" stroke={GRIS} strokeWidth={5} />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={-135} y={-200 + i * 48} width={i % 3 === 2 ? 170 : 270} height={14} fill={GRIS} />
        ))}
        <Texto y={340} tam={44} fill="#706B64">Hoja gris</Texto>
      </g>

      <g transform={`translate(${790 + (1 - der) * 500 - protagonista * 90} ${940 - relieve * 40 + flota}) rotate(${relieve * 3}) scale(${1 + protagonista * 0.18})`}>
        <rect x={-180 + relieve * 26} y={-270 + relieve * 34} width={360} height={540} rx={relieve * 30} fill={TINTA} opacity={relieve * 0.28} />
        <rect x={-180} y={-270} width={360} height={540} rx={relieve * 30} fill="#D9D6D0" stroke={TINTA} strokeWidth={6} />
        <rect x={-180} y={-270} width={360} height={540} rx={relieve * 30} fill={HOJA} stroke={TINTA} strokeWidth={6} opacity={color} />
        <g opacity={1 - color}>
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={-135} y={-200 + i * 48} width={i % 3 === 2 ? 170 : 270} height={14} fill={GRIS} />
          ))}
        </g>
        <rect x={-140} y={-225} width={280 * color} height={66} fill={ROJO} />
        {[0, 1, 2, 3].map((i) => {
          const sube = tramo(frame, [320 + i * 14, 350 + i * 14], [0, 1], Easing.out(Easing.back(2)));
          const pulso = 1 + Math.sin(frame / 7 - i) * 0.08;
          const h = (60 + i * 42) * sube * pulso;
          return <rect key={i} x={-130 + i * 70} y={90 - h} width={50} height={h} fill={i === 3 ? OCRE : VERDE} />;
        })}
        <g opacity={tramo(frame, [440, 460], [0, 1])} transform={`translate(0 180) scale(${frame > 450 ? toque : 1})`}>
          <rect x={-120} y={-44} width={240} height={88} rx={44} fill={VERDE} />
          <Texto y={15} tam={40} fill={HOJA}>Probar</Texto>
        </g>
        <Texto y={340} tam={44} opacity={color}>Prototipo vivo</Texto>
      </g>

      {claves.map((c, i) => {
        const p = tramo(frame, [c.en, c.en + 24], [0, 1], Easing.out(Easing.back(1.8)));
        return (
          <g key={c.t} transform={`translate(${230 + i * 300} 1375) scale(${p})`}>
            <Texto tam={46} mano>{c.t}</Texto>
            <Trazo d="M -110 26 Q 0 8 115 24" p={p} color={OCRE} ancho={12} />
          </g>
        );
      })}
    </Lienzo>
  );
};

// ---------- Tramo 4: la lente enfoca el símbolo ----------

const Lente: React.FC = () => {
  const frame = useReloj();
  const enfoque = tramo(frame, [210, 420], [0, 1]);
  const blur = 22 * (1 - enfoque) + (frame < 210 ? Math.sin(frame / 12) * 4 : 0);
  const marco = useResorte(440, 11, 120);
  const destello = tramo(frame, [438, 444, 470], [0, 0.85, 0]);

  return (
    <>
      <Lienzo>
        {Array.from({ length: 12 }, (_, i) => {
          const base = i * 30;
          const desorden = (random(`g${i}`) - 0.5) * 110 * (1 - enfoque);
          const p = tramo(frame, [20 + i * 8, 60 + i * 8], [0, 1]);
          return (
            <g key={i} transform={`translate(540 960) rotate(${base + desorden + frame * 0.04})`}>
              <Trazo d={`M ${330 + Math.sin(frame / 15 + i) * 16 * (1 - enfoque)} 0 H 430`} p={p} color={enfoque > 0.9 ? VERDE : GRIS} />
            </g>
          );
        })}
        {["¿?", "¿cómo?", "¿qué es?"].map((t, i) => (
          <g
            key={t}
            opacity={tramo(frame, [50 + i * 45, 70 + i * 45, 220, 270], [0, 1, 1, 0])}
            transform={`translate(${[220, 850, 300][i] + Math.sin(frame / 20 + i * 2) * 22} ${[690, 760, 1280][i] + Math.cos(frame / 23 + i) * 18})`}
          >
            <Texto tam={60} mano fill={ROJO}>{t}</Texto>
          </g>
        ))}
        <g transform={`translate(540 960) rotate(${enfoque * 180})`}>
          <circle r={300} fill="none" stroke={TINTA} strokeWidth={14} />
          <circle r={272} fill="none" stroke={TINTA} strokeWidth={26} strokeDasharray="6 22" />
        </g>
        <circle cx={540} cy={960} r={235} fill={HOJA} stroke={TINTA} strokeWidth={5} />
      </Lienzo>

      {/* Bombilla: la idea que pasa de borrosa a nítida */}
      <AbsoluteFill style={{ filter: `blur(${Math.max(0, blur)}px)` }}>
        <Lienzo>
          <g transform={`translate(540 940) scale(${0.9 + enfoque * 0.15})`}>
            <path d="M -55 80 C -60 30 -125 0 -125 -70 C -125 -140 -70 -185 0 -185 C 70 -185 125 -140 125 -70 C 125 0 60 30 55 80 Z" fill={OCRE} stroke={TINTA} strokeWidth={10} />
            <path d="M -55 110 H 55 M -45 140 H 45 M -22 168 H 22" stroke={TINTA} strokeWidth={14} strokeLinecap="round" />
            <path d="M -30 80 L -25 -40 L 0 -5 L 25 -40 L 30 80" stroke={TINTA} strokeWidth={8} fill="none" strokeLinejoin="round" />
          </g>
        </Lienzo>
      </AbsoluteFill>

      <Lienzo>
        <g transform={`translate(540 960) scale(${1.5 - marco * 0.5})`} opacity={tramo(frame, [440, 448], [0, 1])}>
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M ${x * 390} ${y * 280} V ${y * 380} H ${x * 290}`} stroke={ROJO} strokeWidth={18} fill="none" strokeLinecap="round" />
          ))}
        </g>
        <g opacity={tramo(frame, [480, 492], [0, 1])} transform={`translate(540 1330) rotate(-5) scale(${tramo(frame, [480, 500], [1.8, 1], Easing.out(Easing.cubic))})`}>
          <rect x={-200} y={-58} width={400} height={84} fill="none" stroke={VERDE} strokeWidth={8} />
          <Texto tam={52} fill={VERDE}>SE GRABA</Texto>
        </g>
      </Lienzo>
      <AbsoluteFill style={{ backgroundColor: "white", opacity: destello }} />
    </>
  );
};

// ---------- Tramo 5: el cimiento sostiene el arco ----------

const Cimiento: React.FC = () => {
  const frame = useReloj();
  const arco = tramo(frame, [70, 160], [0, 1]);
  const tiembla = tramo(frame, [180, 200, 290, 320], [0, 1, 1, 0]);
  const cede = tramo(frame, [215, 280, 330, 390], [0, 1, 1, 0]);
  const crece = tramo(frame, [380, 500], [0, 1]);
  const sacudida = Math.sin(frame * 1.9) * 16 * tiembla;
  const radio = 270 + crece * 100;
  const solido = 1 - tiembla;

  return (
    <Lienzo>
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI + (i * Math.PI) / 8;
        const r1 = radio + 55;
        const r2 = r1 + 90;
        return (
          <Trazo
            key={i}
            d={`M ${540 + Math.cos(a) * r1} ${1060 + Math.sin(a) * r1} L ${540 + Math.cos(a) * r2} ${1060 + Math.sin(a) * r2}`}
            p={tramo(frame, [420 + i * 6, 445 + i * 6], [0, 1])}
            color={OCRE}
            ancho={12}
          />
        );
      })}
      {/* Las dos mitades del arco se hunden cuando la base tiembla */}
      {([-1, 1] as const).map((lado) => (
        <g key={lado} transform={`translate(${lado * cede * 30} ${cede * 110}) rotate(${-lado * cede * 17} ${540 + lado * radio} 1060)`}>
          <Trazo
            d={`M ${540 + lado * radio} 1060 A ${radio} ${radio} 0 0 ${lado === -1 ? 1 : 0} 540 ${1060 - radio}`}
            p={arco}
            color={cede > 0.1 ? GRIS : ROJO}
            ancho={62}
          />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const cae = tramo(frame, [6 + i * 9, 30 + i * 9], [0, 1], Easing.out(Easing.back(1.4)));
        const col = i % 3;
        const fila = Math.floor(i / 3);
        const x = 170 + col * 250 + sacudida * (fila === 0 ? -1 : 1) + (col - 1) * 30 * tiembla;
        const y = 1170 - fila * 105 - (1 - cae) * 320;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={240}
            height={96}
            rx={8}
            fill={solido > 0.5 ? VERDE : GRIS}
            stroke={TINTA}
            strokeWidth={6}
            opacity={cae}
            transform={`rotate(${(random(`r${i}`) - 0.5) * 20 * tiembla} ${x + 120} ${y + 48})`}
          />
        );
      })}
      <Texto x={540 + sacudida} y={1232} tam={52} fill={HOJA}>SUSTANCIA</Texto>
      <g opacity={tramo(frame, [130, 160], [0, 1])}>
        <Texto x={540} y={1340} tam={46} mano fill={tiembla > 0.5 ? ROJO : TINTA}>
          {tiembla > 0.5 ? "sin base, se cae" : crece > 0.5 ? "la verdad se multiplica" : "puesta en escena"}
        </Texto>
      </g>
    </Lienzo>
  );
};

// ---------- Tramo 6: el eje se estabiliza ----------

const Eje: React.FC = () => {
  const frame = useReloj();
  const entra = useResorte(5);
  const giro = 20 * Math.exp(-frame / 60) * Math.cos(frame / 13);
  const calma = tramo(frame, [190, 270], [0, 1]);
  const respira = 1 + Math.sin(frame / 24) * 0.025;

  return (
    <Lienzo>
      {[0, 1, 2].map((i) => {
        const p = ((frame + i * 40) % 120) / 120;
        return (
          <circle key={i} cx={540} cy={900} r={80 + p * 340} fill="none" stroke={OCRE} strokeWidth={6} opacity={calma * (1 - p) * 0.8} />
        );
      })}
      <Trazo d="M 540 900 Q 534 1070 540 1240" p={tramo(frame, [0, 40], [0, 1])} ancho={18} />
      <Trazo d="M 380 1245 Q 540 1225 700 1245" p={tramo(frame, [30, 60], [0, 1])} ancho={18} />
      <g transform={`translate(540 900) rotate(${giro}) scale(${entra * respira})`}>
        <line x1={-340} x2={340} y1={0} y2={0} stroke={TINTA} strokeWidth={16} strokeLinecap="round" />
        {([-1, 1] as const).map((l) => (
          <g key={l} transform={`translate(${l * 310} 0) rotate(${-giro})`}>
            <line x1={0} x2={0} y1={0} y2={80} stroke={TINTA} strokeWidth={6} />
            <rect x={-145} y={80} width={290} height={100} rx={16} fill={l === -1 ? VERDE : ROJO} stroke={TINTA} strokeWidth={6} />
            <Texto y={146} tam={44} fill={HOJA}>{l === -1 ? "Coherencia" : "Claridad"}</Texto>
          </g>
        ))}
        <circle r={38} fill={OCRE} stroke={TINTA} strokeWidth={8} />
      </g>
      <g opacity={calma} transform={`translate(540 ${1360 - calma * 20})`}>
        <Texto tam={50} mano fill={VERDE}>sin rogar atención</Texto>
      </g>
    </Lienzo>
  );
};

// ---------- Cierre (90 frames después de la voz) ----------

const ClosingBrand: React.FC = () => {
  const frame = useReloj();
  const arriba = useResorte(0, 18, 100);
  const firma = "Emmanuel con su filosofía";

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        fontFamily: SERIF,
        color: TINTA,
      }}
    >
      <div
        style={{
          fontSize: 50,
          fontWeight: 700,
          textAlign: "center",
          padding: "0 60px",
          opacity: tramo(frame, [0, 16], [0, 1]),
          translate: `0px ${(1 - arriba) * 40}px`,
        }}
      >
        Reflexiona y crece cada día 🌱
      </div>
      <div
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: OCRE,
          width: tramo(frame, [8, 30], [0, 420]),
          margin: "48px 0",
        }}
      />
      <div style={{ fontSize: 46, fontStyle: "italic", paddingLeft: 60, paddingRight: 60, whiteSpace: "nowrap" }}>
        {Array.from(firma).map((letra, i) => (
          // La última letra termina en el frame 42 del cierre
          <span key={i} style={{ opacity: tramo(frame, [14 + i, 18 + i], [0, 1]) }}>
            {letra}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Composición ----------

const ESCENAS = [
  {
    diseno: 594,
    etiqueta: "el problema",
    titulo: "Hacerlo bien no basta",
    Visual: Ruido,
    frases: [
      { desde: 0, texto: "La mayoría cree que hacer bien su trabajo basta," },
      { desde: 300, texto: "pero lo que no se percibe se pierde en el ruido." },
    ],
  },
  {
    diseno: 528,
    etiqueta: "Ley 37",
    titulo: "Crea espectáculos convincentes",
    Visual: Telon,
    frases: [
      { desde: 0, texto: "Crea espectáculos convincentes:" },
      { desde: 180, texto: "no es gritar," },
      { desde: 325, texto: "es dar forma visual y memorable." },
    ],
  },
  {
    diseno: 660,
    etiqueta: "la diferencia",
    titulo: "Plano o vivo",
    Visual: Comparativa,
    frases: [
      { desde: 0, texto: "Hoja gris vs. prototipo vivo," },
      { desde: 190, texto: "con contraste, ritmo y propósito." },
    ],
  },
  {
    diseno: 594,
    etiqueta: "el encuadre",
    titulo: "Que se vea claro",
    Visual: Lente,
    frases: [
      { desde: 0, texto: "Sin alma obligas al otro a imaginar;" },
      { desde: 220, texto: "con escenario y encuadre," },
      { desde: 440, texto: "el mensaje se graba." },
    ],
  },
  {
    diseno: 528,
    etiqueta: "la condición",
    titulo: "Primero, sustancia",
    Visual: Cimiento,
    frases: [
      { desde: 0, texto: "El espectáculo sin sustancia se cae rápido;" },
      { desde: 340, texto: "la puesta en escena multiplica la verdad." },
    ],
  },
  {
    diseno: 396,
    etiqueta: "la fórmula",
    titulo: "Coherencia + claridad",
    Visual: Eje,
    frases: [{ desde: 0, texto: "= no necesitas rogar atención." }],
  },
];

export const Ley37: React.FC = () => (
  <AbsoluteFill>
    <Papel />
    <Audio src={staticFile("37.mp3")} />
    {ESCENAS.map(({ diseno, Visual, ...textos }, i) => {
      const duracion = CORTES[i + 1] - CORTES[i];
      return (
        <Sequence key={diseno + textos.titulo} from={CORTES[i]} durationInFrames={duracion}>
          <Ritmo.Provider value={diseno / duracion}>
            <Escena duracion={diseno} {...textos}>
              <Visual />
            </Escena>
          </Ritmo.Provider>
        </Sequence>
      );
    })}
    <Sequence from={VOZ_FRAMES} durationInFrames={CIERRE_FRAMES}>
      <ClosingBrand />
    </Sequence>
  </AbsoluteFill>
);
