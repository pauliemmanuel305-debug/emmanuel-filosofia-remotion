import React from "react";
import {
  AbsoluteFill, Audio, Easing, interpolate, random, Sequence,
  spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";

export const LEY38_DURATION = 1565;
const AUDIO_VOZ = "locucionley38.mp3";
const VOZ_FRAMES = 1520;
const RESPIRO_FINAL_FRAMES = 45; // VOZ_FRAMES + respiro = LEY38_DURATION

const PAPEL = "#f3ead8";
const TINTA = "#17130f";
const ROJO = "#a5281b";
const AZUL = "#1f3a5c";
const OCRE = "#d08a1e";
const SERIF = "Georgia, 'Times New Roman', serif";

/* ---------- utilidades ---------- */
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

const usePop = (inicio: number, damping = 13) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - inicio, fps, config: { damping, mass: 0.8 } });
};

// Línea con pulso de mano: determinista, igual en cada render
const aMano = (pts: [number, number][], seed: string, amp = 5) => {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1];
    const [x2, y2] = pts[i];
    const mx = (x1 + x2) / 2 + (random(`${seed}x${i}`) - 0.5) * amp * 2;
    const my = (y1 + y2) / 2 + (random(`${seed}y${i}`) - 0.5) * amp * 2;
    d += ` Q ${mx} ${my} ${x2} ${y2}`;
  }
  return d;
};

const Trazo: React.FC<{
  d: string; p?: number; color?: string; w?: number; fill?: string; opacity?: number;
}> = ({ d, p = 1, color = TINTA, w = 7, fill = "none", opacity = 1 }) => (
  <path
    d={d} pathLength={1} fill={fill} stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round"
    strokeDasharray="1 1" strokeDashoffset={1 - p}
    opacity={p <= 0.001 ? 0 : opacity}
  />
);

const Rotulo: React.FC<{
  x: number; y: number; inicio: number; children: string;
  size?: number; color?: string; giro?: number;
}> = ({ x, y, inicio, children, size = 40, color = TINTA, giro = 0 }) => {
  const s = usePop(inicio);
  return (
    <text
      x={0} y={0} textAnchor="middle" fontFamily={SERIF} fontWeight={700}
      fontSize={size} letterSpacing={3} fill={color}
      opacity={Math.min(1, Math.max(0, s))}
      transform={`translate(${x} ${y + (1 - s) * 30}) rotate(${giro})`}
    >
      {children}
    </text>
  );
};

const Lienzo: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: interpolate(frame, [0, 8], [0, 1], clamp) }}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">{children}</svg>
    </AbsoluteFill>
  );
};

/* ---------- fondo de cuaderno ---------- */
const Papel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PAPEL }}>
    <svg width="100%" height="100%" viewBox="0 0 1080 1920">
      {Array.from({ length: 20 }, (_, i) => (
        <line key={i} x1={0} x2={1080} y1={150 + i * 90} y2={150 + i * 90} stroke={AZUL} opacity={0.07} strokeWidth={2} />
      ))}
      <line x1={70} x2={70} y1={0} y2={1920} stroke={ROJO} opacity={0.18} strokeWidth={3} />
      {Array.from({ length: 1100 }, (_, i) => {
        const x = random(`fx${i}`) * 1080;
        const y = random(`fy${i}`) * 1920;
        return (
          <line key={i} x1={x} y1={y} x2={x + random(`fa${i}`) * 12 - 6} y2={y + random(`fb${i}`) * 5}
            stroke="#6b5533" strokeWidth={1.3} opacity={0.17} />
        );
      })}
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(90,62,25,0.20) 100%)" }} />
  </AbsoluteFill>
);

/* ---------- Escena 1: tinta contra marco rígido ---------- */
const Escena1: React.FC = () => {
  const f = useCurrentFrame();
  const golpes = [62, 95, 128, 165];
  const esquinas: [number, number][] = [[250, 500], [830, 1140], [830, 500], [250, 1140]];
  const tiempos = [0, 40, 62, 76, 95, 108, 128, 142, 165, 187];
  const xs = [540, 540, 280, 500, 800, 580, 800, 580, 280, 360];
  const ys = [820, 820, 530, 770, 1110, 870, 530, 770, 1110, 1030];
  const ease = { ...clamp, easing: Easing.in(Easing.quad) };
  const bx = interpolate(f, tiempos, xs, ease);
  const by = interpolate(f, tiempos, ys, ease);
  const late = 1 + Math.sin(f / 6) * 0.035;
  const marco = prog(f, 0, 30);

  return (
    <Lienzo>
      <Trazo d={aMano([[220, 470], [860, 470], [860, 1170], [220, 1170], [220, 470]], "m1", 4)} p={marco} w={6} />
      {esquinas.map(([x, y], i) => {
        const t = f - golpes[i];
        const vib = t >= 0 ? Math.sin(t * 2.2) * 18 * Math.exp(-t / 8) : 0;
        const dx = x < 540 ? 1 : -1;
        const dy = y < 820 ? 1 : -1;
        const cx = x - dx * 30;
        const cy = y - dy * 30;
        return (
          <g key={i} transform={`translate(${vib * dx} ${vib * dy})`}>
            <Trazo d={`M ${cx} ${cy + dy * 130} L ${cx} ${cy} L ${cx + dx * 130} ${cy}`}
              p={prog(f, 8 + i * 4, 30 + i * 4)} w={22} color={t >= 0 && t < 14 ? ROJO : TINTA} />
            {t >= 0 && Array.from({ length: 7 }, (_, k) => {
              const a = (k / 7) * Math.PI * 2 + random(`s${i}${k}`);
              const r = interpolate(t, [0, 12], [10, 55 + random(`r${i}${k}`) * 45], clamp);
              return <circle key={k} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r}
                r={5 + random(`t${i}${k}`) * 10} fill={TINTA} />;
            })}
          </g>
        );
      })}
      <g transform={`translate(${bx} ${by}) rotate(${f * 2}) scale(${late})`}>
        <path d="M -70 -20 C -68 -75 10 -88 48 -58 C 95 -42 78 18 60 46 C 38 92 -30 76 -56 52 C -92 34 -70 8 -70 -20 Z" fill={TINTA} />
      </g>
      <text x={bx} y={by + 16} textAnchor="middle" fill={PAPEL} fontFamily={SERIF} fontSize={46} fontStyle="italic">razón</text>
      <Rotulo x={540} y={370} inicio={70} size={72} color={ROJO} giro={-4}>FRICCIÓN</Rotulo>
      <Rotulo x={540} y={1300} inicio={158} size={40}>EN CADA ESQUINA</Rotulo>
    </Lienzo>
  );
};

/* ---------- Escena 2: interior libre / exterior sobrio ---------- */
const Escena2: React.FC = () => {
  const f = useCurrentFrame();
  const num = usePop(8);
  const sube = prog(f, 70, 92);
  const libro = usePop(76);
  const mascara = usePop(122, 18);
  const vaiven = Math.sin(f / 7) * 8;

  return (
    <Lienzo>
      <g transform={`translate(540 ${interpolate(sube, [0, 1], [820, 370])}) scale(${num * interpolate(sube, [0, 1], [1, 0.48])})`}>
        <text y={90} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={340} fill={TINTA}>38</text>
        <Trazo d="M -250 -40 C -230 -230 240 -250 260 -30 C 280 170 -210 220 -270 40 C -290 -60 -170 -170 10 -190" p={prog(f, 18, 55)} color={ROJO} w={12} />
      </g>
      <g opacity={Math.min(1, libro)} transform={`translate(0 ${(1 - libro) * 120})`}>
        <rect x={170} y={540} width={740} height={640} rx={18} fill="#fffaf0" stroke={TINTA} strokeWidth={7} />
        <g transform={`translate(0 ${vaiven})`}>
          <Trazo d="M 340 720 C 420 650 470 780 380 790 C 270 800 280 620 420 620 C 560 620 520 870 340 850" p={prog(f, 85, 120)} color={ROJO} w={9} />
          <Trazo d="M 230 940 L 290 880 L 330 970 L 390 890 L 430 980 L 500 900" p={prog(f, 95, 128)} color={AZUL} w={9} />
          <Trazo d="M 350 1030 L 372 1085 L 430 1088 L 385 1122 L 402 1160 L 350 1130 L 300 1160 L 315 1115 L 270 1088 L 328 1085 Z" p={prog(f, 104, 140)} color={OCRE} w={8} />
        </g>
        <g transform={`translate(${(1 - mascara) * 700} 0)`} opacity={f < 122 ? 0 : 1}>
          <rect x={540} y={520} width={390} height={680} rx={10} fill={AZUL} />
          {Array.from({ length: 8 }, (_, i) => (
            <Trazo key={i} d={`M 590 ${600 + i * 72} L 880 ${600 + i * 72}`} p={prog(f, 134 + i * 4, 148 + i * 4)} color={PAPEL} w={10} />
          ))}
        </g>
      </g>
      <Rotulo x={355} y={1275} inicio={84} color={ROJO}>POR DENTRO</Rotulo>
      <Rotulo x={725} y={1275} inicio={132} color={AZUL}>POR FUERA</Rotulo>
    </Lienzo>
  );
};

/* ---------- Escena 3: miradas, grietas y pasos ---------- */
const Escena3: React.FC = () => {
  const f = useCurrentFrame();
  const ojos: [number, number][] = [[230, 460], [850, 460], [200, 760], [880, 760], [300, 1030], [780, 1030]];
  const juicio = f >= 172;
  const agita = interpolate(f, [0, 100], [0.6, 1.25], clamp);

  return (
    <Lienzo>
      {ojos.map(([x, y], i) => {
        const ini = 20 + i * 16;
        const abre = prog(f, ini, ini + 14);
        const color = juicio ? ROJO : TINTA;
        return (
          <g key={i}>
            <polygon points={`${x},${y} 500,740 580,790`} fill={OCRE} opacity={prog(f, ini + 10, ini + 30) * 0.24} />
            <g transform={`translate(${x} ${y}) scale(1 ${Math.max(0.05, abre)})`} opacity={abre}>
              <path d="M -70 0 Q 0 -55 70 0 Q 0 55 -70 0 Z" fill="#fffaf0" stroke={color} strokeWidth={8} />
              <circle cx={(540 - x) * 0.05} cy={(760 - y) * 0.05} r={20} fill={color} />
            </g>
          </g>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.35;
        const pts: [number, number][] = [120, 170, 215, 265].map((r, k) => [
          540 + Math.cos(a + (k % 2 ? 0.14 : -0.08)) * r,
          760 + Math.sin(a + (k % 2 ? 0.14 : -0.08)) * r,
        ]);
        return <Trazo key={i} d={aMano(pts, `g${i}`, 12)} p={prog(f, 70 + i * 6, 100 + i * 6)} w={5} />;
      })}
      <g transform={`translate(540 760) rotate(${Math.sin(f / 3) * 7}) scale(${agita + Math.sin(f / 2) * 0.04})`}>
        <Trazo d="M -80 0 C -60 -120 90 -90 60 0 C 30 90 -110 40 -40 -50 C 40 -130 120 60 0 80 C -120 90 -50 -100 40 -40 C 110 10 0 100 -80 0" p={prog(f, 0, 45)} color={ROJO} w={12} />
      </g>
      {Array.from({ length: 6 }, (_, i) => {
        const ini = 110 + i * 14;
        const x = 240 + i * 118;
        const y = 1210 + (i % 2) * 70;
        return (
          <g key={i} opacity={prog(f, ini, ini + 6)}>
            <g transform={`translate(${x} ${y}) rotate(${80 + (i % 2) * 10})`}>
              <ellipse rx={22} ry={36} fill={TINTA} />
              <circle cy={52} r={17} fill={TINTA} />
            </g>
            <Trazo d={`M ${x - 62} ${y} a 52 52 0 1 0 104 0 a 52 52 0 1 0 -104 0`} p={prog(f, ini + 8, ini + 26)} color={ROJO} w={5} />
          </g>
        );
      })}
      <Rotulo x={540} y={320} inicio={172} size={62} color={ROJO} giro={-3}>TODOS JUZGAN</Rotulo>
    </Lienzo>
  );
};

/* ---------- Escena 4: ruido fuera, criterio dentro ---------- */
const Escena4: React.FC = () => {
  const f = useCurrentFrame();
  const calma = prog(f, 130, 235);
  const nucleo = usePop(12);
  const onda = (r: number, fase: number, amp: number) => {
    const pts = Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const rr = r + Math.sin(a * 12 + fase) * amp;
      return `${540 + Math.cos(a) * rr},${760 + Math.sin(a) * rr}`;
    });
    return `M ${pts.join(" L ")} Z`;
  };

  return (
    <Lienzo>
      {[0, 1, 2, 3].map((i) => {
        const fase = ((f + i * 14) % 56) / 56;
        return (
          <path key={i} d={onda(200 + fase * 210, f / 4 + i, 24 * (1 - calma))} fill="none"
            stroke={i % 2 ? TINTA : ROJO} strokeWidth={6}
            opacity={(1 - fase) * interpolate(calma, [0, 1], [1, 0.12])} />
        );
      })}
      <g transform={`translate(540 760) scale(${nucleo * (1 + Math.sin(f / 14) * 0.025)})`}>
        <path d="M 0 -160 L 140 -80 L 140 80 L 0 160 L -140 80 L -140 -80 Z" fill={AZUL} stroke={TINTA} strokeWidth={10} />
        <text y={-6} textAnchor="middle" fontFamily={SERIF} fontSize={40} fill={PAPEL}>TU</text>
        <text y={48} textAnchor="middle" fontFamily={SERIF} fontSize={46} fontWeight={700} fill={PAPEL}>CRITERIO</text>
      </g>
      <Trazo d="M 540 570 C 790 570 790 950 540 950 C 290 950 290 570 540 570" p={prog(f, 145, 190)} w={11} />
      {["discutir", "provocar", "imponerte"].map((t, i) => {
        const x0 = [270, 800, 540][i];
        const y0 = [480, 540, 1100][i];
        const huye = prog(f, 180 + i * 16, 240 + i * 10);
        return (
          <g key={t} opacity={prog(f, 40 + i * 20, 55 + i * 20) * (1 - huye)}
            transform={`translate(${x0 + (x0 - 540) * huye * 0.35} ${y0 + (y0 - 760) * huye * 0.45})`}>
            <rect x={-120} y={-42} width={240} height={76} rx={8} fill="#fffaf0" stroke={ROJO} strokeWidth={5} />
            <text y={10} textAnchor="middle" fontFamily={SERIF} fontSize={36} fill={ROJO}>{t}</text>
          </g>
        );
      })}
      <Rotulo x={540} y={1275} inicio={150} color={AZUL}>INTACTO POR DENTRO</Rotulo>
    </Lienzo>
  );
};

/* ---------- Escena 5: cuaderno, códigos y ficha ---------- */
const Escena5: React.FC = () => {
  const f = useCurrentFrame();
  const cierre = prog(f, 55, 110);
  const hoja = Math.cos(cierre * Math.PI); // 1 abierto, -1 cerrado
  const energia = prog(f, 165, 245);
  const avanza = usePop(275, 14);
  const luz = prog(f, 255, 285);
  const fichaX = 295 + avanza * 490;

  return (
    <Lienzo>
      <Trazo d="M 160 370 L 920 370 L 920 900 L 160 900 Z" p={prog(f, 100, 155)} color={AZUL} w={8} />
      <g transform={`translate(${interpolate(cierre, [0, 1], [0, -160])} 0)`}>
        <rect x={540} y={450} width={320} height={380} rx={10} fill="#fffaf0" stroke={TINTA} strokeWidth={6} />
        <g transform={`translate(540 0) scale(${hoja} 1) translate(-540 0)`}>
          <rect x={220} y={450} width={320} height={380} rx={10} fill={hoja > 0 ? "#fffaf0" : ROJO} stroke={TINTA} strokeWidth={6} />
          {hoja > 0 && [0, 1, 2, 3].map((i) => (
            <Trazo key={i} d={aMano([[260, 530 + i * 75], [340, 515 + i * 75], [420, 540 + i * 75], [500, 525 + i * 75]], `n${i}`, 30)}
              p={prog(f, 8 + i * 10, 28 + i * 10)} color={AZUL} w={6} />
          ))}
        </g>
        <line x1={540} y1={450} x2={540} y2={830} stroke={TINTA} strokeWidth={10} />
        <text x={700} y={655} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={46}
          fill={PAPEL} opacity={prog(f, 100, 118)}>mis ideas</text>
      </g>
      <Rotulo x={540} y={330} inicio={120} color={AZUL}>CÓDIGOS MÍNIMOS</Rotulo>

      <g opacity={prog(f, 160, 175)}>
        <rect x={290} y={940} width={500} height={54} rx={12} fill="none" stroke={TINTA} strokeWidth={6} />
        <rect x={298} y={948} width={484 * energia} height={38} rx={7} fill={OCRE} />
        <text x={540} y={1052} textAnchor="middle" fontFamily={SERIF} fontSize={34} fill={TINTA}>energía reservada</text>
      </g>

      <g opacity={prog(f, 180, 200)}>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={210 + i * 110} y={1260} width={110} height={65} fill={i % 2 ? TINTA : "#fffaf0"} stroke={TINTA} strokeWidth={4} />
        ))}
        <g transform={`translate(${fichaX} ${1260 - Math.sin(Math.min(1, avanza) * Math.PI) * 20})`}>
          <circle cy={-80} r={120 + Math.sin(f / 5) * 8} fill={OCRE} opacity={luz * 0.3} />
          <path d="M -55 20 L 55 20 L 32 -5 L 18 -85 C 55 -105 45 -165 0 -165 C -45 -165 -55 -105 -18 -85 L -32 -5 Z"
            fill={luz > 0.5 ? OCRE : TINTA} stroke={TINTA} strokeWidth={8} strokeLinejoin="round" />
        </g>
      </g>
    </Lienzo>
  );
};

/* ---------- Escena 6: eje estable sin fricción ---------- */
const Escena6: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [10, 170], [230, 850], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const giro = ((x - 230) / 130) * (180 / Math.PI);

  return (
    <Lienzo>
      <Trazo d={aMano([[140, 1000], [400, 1000], [680, 1000], [940, 1000]], "eje", 3)} p={prog(f, 0, 25)} w={10} />
      {[430, 610, 790].map((gx, i) => {
        const sube = prog(x, gx - 270, gx - 160);
        return (
          <g key={gx} transform={`translate(${gx} ${-sube * 100})`} opacity={1 - sube}>
            <rect x={-12} y={720 - i * 6} width={24} height={270 + i * 6} rx={8} fill={ROJO} />
          </g>
        );
      })}
      <Trazo d={`M 140 1060 L ${x} 1060`} p={1} color={AZUL} w={7} opacity={0.5} />
      <g transform={`translate(${x} 865) rotate(${giro})`}>
        <circle r={130} fill="#fffaf0" stroke={TINTA} strokeWidth={14} />
        {[0, 60, 120].map((a) => (
          <line key={a} x1={-122} x2={122} transform={`rotate(${a})`} stroke={AZUL} strokeWidth={8} />
        ))}
        <circle r={28} fill={OCRE} stroke={TINTA} strokeWidth={8} />
      </g>
      <Rotulo x={540} y={500} inicio={8} size={56} color={AZUL}>MENTE LIBRE</Rotulo>
      <Rotulo x={540} y={590} inicio={52} size={56}>TRATO PRUDENTE</Rotulo>
      <Rotulo x={540} y={1190} inicio={108} size={44} color={ROJO}>NADA TE FRENA</Rotulo>
    </Lienzo>
  );
};

/* ---------- Escena 7: cierre de marca ---------- */
const CAMBIO_FIRMA = 1465 - 1372;

const ClosingBrand: React.FC = () => {
  const f = useCurrentFrame();
  const arriba = usePop(0, 18);
  const firma = Array.from("Emmanuel con su filosofía");
  const base: React.CSSProperties = {
    position: "absolute", width: "100%", boxSizing: "border-box",
    paddingLeft: 60, paddingRight: 60, textAlign: "center",
    whiteSpace: "nowrap", fontFamily: SERIF, fontSize: 46, color: TINTA,
  };

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        <Trazo d="M 540 700 C 535 640 545 590 540 540" p={prog(f, 0, 30)} color="#3d6b35" w={12} />
        <Trazo d="M 540 600 C 470 610 430 560 430 520 C 500 510 540 550 540 600" p={prog(f, 20, 50)} color="#3d6b35" w={9} />
        <Trazo d="M 540 560 C 590 570 650 530 655 470 C 580 460 545 505 540 560" p={prog(f, 34, 68)} color="#3d6b35" w={9} />
        <Trazo d={aMano([[350, 890], [480, 884], [600, 896], [730, 888]], "div", 14)} p={prog(f, 40, 88)} color={ROJO} w={6} />
      </svg>
      <div style={{ ...base, top: 760, opacity: Math.min(1, arriba), translate: `0px ${(1 - arriba) * 35}px` }}>
        Reflexiona y crece cada día 🌱
      </div>
      <div style={{ ...base, top: 970, fontStyle: "italic", fontWeight: 700 }}>
        {firma.map((c, i) => {
          const ini = CAMBIO_FIRMA + i * 1.8;
          return (
            <span key={i} style={{
              display: "inline-block", whiteSpace: "pre",
              opacity: interpolate(f, [ini, ini + 5], [0, 1], clamp),
              translate: `0px ${interpolate(f, [ini, ini + 7], [18, 0], clamp)}px`,
            }}>{c}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- subtítulos (tiempos del .srt x 30) ---------- */
// Las frases 12 y 13 del .srt se muestran en ClosingBrand
const SUBTITULOS: [number, number, string][] = [
  [0, 158, "Tener razón en silencio, no te ahorra fricción si te empeñas en llevar la contraria en cada"],
  [158, 188, "esquina."],
  [188, 264, "Ahí está la ley 38."],
  [264, 373, "Piensa como quieras, pero compórtate como los demás."],
  [373, 545, "En público, exhibir rarezas gratuitas o presumir tu inconformidad solo convierte a todos en"],
  [545, 604, "jueces de tus pasos."],
  [604, 749, "La libertad real no está en gritar que eres distinto, sino en conservar tu criterio"],
  [749, 870, "por dentro mientras evitas batallas inútiles por fuera."],
  [870, 1031, "Quien entiende esto, guarda sus ideas en un cuaderno propio, respeta los códigos mínimos"],
  [1031, 1193, "del entorno y reserva su energía para el momento en que sí vale la pena mover ficha."],
  [1193, 1372, "Si tu mente es libre y tu trato es prudente, nadie tiene motivo para frenarte."],
];

const Subtitulo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const actual = SUBTITULOS.find(([a, b]) => frame >= a && frame < b);
  if (!actual) return null;
  const [inicio, , texto] = actual;
  const s = spring({ frame: frame - inicio, fps, config: { damping: 200 }, durationInFrames: 9 });
  return (
    <div style={{ position: "absolute", top: 1400, left: 110, right: 110, display: "flex", justifyContent: "center" }}>
      <div style={{
        background: TINTA, color: "#fffaf0", fontFamily: SERIF, fontSize: 46, lineHeight: 1.3,
        textAlign: "center", padding: "22px 34px", borderRadius: 14,
        opacity: s, translate: `0px ${(1 - s) * 22}px`,
      }}>
        {texto}
      </div>
    </div>
  );
};

/* ---------- composición ---------- */
const ESCENAS: [number, number, React.FC][] = [
  [0, 188, Escena1],
  [188, 373, Escena2],
  [373, 604, Escena3],
  [604, 870, Escena4],
  [870, 1193, Escena5],
  [1193, 1372, Escena6],
  [1372, VOZ_FRAMES + RESPIRO_FINAL_FRAMES, ClosingBrand],
];

export const Ley38: React.FC = () => (
  <AbsoluteFill>
    <Papel />
    <Audio src={staticFile("locucionley38.mp3")} />
    {ESCENAS.map(([desde, hasta, Escena]) => (
      <Sequence key={desde} from={desde} durationInFrames={hasta - desde}>
        <Escena />
      </Sequence>
    ))}
    <Subtitulo />
  </AbsoluteFill>
);
