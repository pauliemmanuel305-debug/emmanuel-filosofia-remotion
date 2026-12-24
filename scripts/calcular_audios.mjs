import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const carpetaPublic = path.resolve(__dirname, "..", "public");

const args = process.argv.slice(2);
const segundosArg = args[0] ? Number(args[0]) : null;
const fps = args[1] ? Number(args[1]) : 30;

if (!fs.existsSync(carpetaPublic)) {
  console.error(`No existe la carpeta public en: ${carpetaPublic}`);
  process.exit(1);
}

if (!Number.isFinite(fps) || fps <= 0) {
  console.error("Los FPS deben ser un número mayor que 0 (ej. 30 o 60).");
  process.exit(1);
}

const archivos = fs
  .readdirSync(carpetaPublic)
  .filter((f) => f.toLowerCase().endsWith(".mp3"))
  .sort();

console.log(`\n=== Audios en public (${fps} FPS) ===\n`);

if (archivos.length === 0) {
  console.log("No se encontraron archivos .mp3 en public.");
} else {
  for (const archivo of archivos) {
    const ruta = path.join(carpetaPublic, archivo);
    const stats = fs.statSync(ruta);
    const kb = (stats.size / 1024).toFixed(1);
    const fecha = stats.mtime.toLocaleString("es-CO");
    console.log(`- ${archivo} | ${kb} KB | Modificado: ${fecha}`);
  }
}

if (segundosArg !== null) {
  if (!Number.isFinite(segundosArg) || segundosArg <= 0) {
    console.error("\nEl tiempo en segundos debe ser un número válido mayor que 0.");
    process.exit(1);
  }

  const frames = Math.round(segundosArg * fps);
  const mins = Math.floor(segundosArg / 60);
  const segs = (segundosArg % 60).toFixed(1).padStart(4, "0");

  console.log("\n=== Cálculo para Remotion ===");
  console.log(`Duración: ${mins}:${segs} (${segundosArg}s)`);
  console.log(`Frames (${fps} FPS): ${frames}`);
} else {
  console.log("\nTip: pásale los segundos para calcular frames exactos.");
  console.log("Ejemplo: node scripts\\calcular_audios.mjs 159");
  console.log("Con otros FPS: node scripts\\calcular_audios.mjs 45 60");
}