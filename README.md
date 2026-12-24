# Emmanuel · Video #1 — "Perder a alguien…"
1080×1920 · 30 fps · 50 s · Remotion 4.0.250

## Ejecutar
```bash
npm install
npm run dev        # Remotion Studio (reloj verde de tiempos en la esquina)
npm run render     # out/emmanuel-01.mp4
npm run portada    # out/portada.png
```
Node 18+. Sin archivos extra ya renderiza con escenas procedurales (siluetas, lluvia, paralaje, luz).

## Archivos que debes aportar
| Archivo | Qué es | Activar |
|---|---|---|
| `public/audio/voz.mp3` | **Narración completa en una sola toma** (texto y pausas en `GUION_VOZ.txt`) | `HAS_VOICE = true` |
| `public/audio/musica.mp3` | Piano/ambient instrumental, ≥ 50 s, sin voz | `HAS_MUSIC = true` |
| `public/audio/lluvia.mp3`, `ciudad.mp3`, `viento.mp3` | Ambientes en bucle, discretos | `HAS_AMBIENT = true` |
| `public/clips/01…07-*.mp4` | Clips reales (opcional, ver nombres en `src/script.ts`) | `USE_CLIPS = true` |

Voz: grábala tú o genera una con un servicio de voz en español de calidad (grave, pausada). Pídele pausas largas
tras "no lo entiendas", "olvidarte de ti" e "imprescindible". Usa licencias que permitan redes sociales
en música, ambientes y clips (Pexels/Pixabay/Coverr u otras; revisa cada licencia).

## Sincronizar subtítulos (5 minutos)
1. Activa `HAS_VOICE` y abre `npm run dev`.
2. Pausa donde empieza cada frase; el reloj verde marca el segundo exacto.
3. Corrige `t0/t1` en `LINES` de `src/script.ts`. Si tu voz dura más de 50 s, sube `SECONDS` o recorta pausas.
4. Si todo va desplazado por igual, usa `VOICE_OFFSET_S`.
5. Ajusta `from` en `SCENES` para que cada imagen cambie con su frase.

## Clips sugeridos por escena
01 persona caminando de noche bajo la lluvia · 02 ventana con gotas y ciudad desenfocada ·
03 teléfono en habitación oscura (sin marcas ni interfaz) · 04 silueta sola en paisaje amplio ·
05 caminata al amanecer · 06 caminar hacia la luz entre naturaleza · 07 fondo oscuro cálido.

## Mapa del código
`script.ts` guion/tiempos/escenas/interruptores · `Video.tsx` composición y mezcla de audio ·
`Scene.tsx` zoom y paneo simulados · `Procedural.tsx` escenas propias · `Captions.tsx` subtítulos con spring ·
`FinalCard.tsx` frase final y firma · `Grade.tsx` color, viñeta y grano.
