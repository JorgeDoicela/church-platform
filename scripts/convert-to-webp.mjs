#!/usr/bin/env node

/**
 * Convierte recursivamente imagenes raster (.png, .jpg, .jpeg, .bmp, .tif, .tiff)
 * a formato WebP utilizando FFmpeg (libwebp) sin dependencias npm externas.
 *
 * Uso:
 *   node scripts/convert-to-webp.mjs [opciones]
 *
 * Opciones:
 *   --dir <ruta>          Directorio objetivo (por defecto: frontend/public/images)
 *   --quality <0-100>     Calidad de compresion WebP (por defecto: 82)
 *   --lossless            Compresion sin perdida (recomendado solo para graficos/iconos)
 *   --force               Reconvierte aunque el .webp exista y sea mas reciente
 *   --delete-originals    Elimina los archivos originales tras una conversion exitosa
 *   --dry-run             Muestra que archivos se procesarian sin modificar el disco
 *   --help, -h            Muestra esta ayuda
 */

import { spawnSync } from 'node:child_process';
import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const SUPPORTED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.bmp', '.tif', '.tiff']);
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DIR = path.join(REPO_ROOT, 'frontend', 'public', 'images');
const DEFAULT_QUALITY = 82;

function printHelp() {
  console.log(`Uso: node scripts/convert-to-webp.mjs [opciones]

Opciones:
  --dir <ruta>          Directorio objetivo (por defecto: frontend/public/images)
  --quality <0-100>     Calidad de compresion WebP (por defecto: ${DEFAULT_QUALITY})
  --lossless            Activa compresion sin perdida
  --force               Reconvierte aunque el .webp exista y este actualizado
  --delete-originals    Elimina los archivos originales tras convertir con exito
  --dry-run             Simula la ejecucion sin escribir ni borrar archivos
  --help, -h            Muestra esta ayuda`);
}

function parseArgs(argv) {
  const options = {
    dir: DEFAULT_DIR,
    quality: DEFAULT_QUALITY,
    lossless: false,
    force: false,
    deleteOriginals: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    switch (arg) {
      case '--help':
      case '-h':
        options.help = true;
        break;
      case '--dir': {
        const value = argv[++i];
        if (!value) {
          throw new Error('La opcion --dir requiere una ruta.');
        }
        options.dir = path.resolve(process.cwd(), value);
        break;
      }
      case '--quality': {
        const raw = argv[++i];
        const parsed = Number.parseInt(raw ?? '', 10);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
          throw new Error('La opcion --quality debe ser un entero entre 0 y 100.');
        }
        options.quality = parsed;
        break;
      }
      case '--lossless':
        options.lossless = true;
        break;
      case '--force':
        options.force = true;
        break;
      case '--delete-originals':
        options.deleteOriginals = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      default:
        throw new Error(`Opcion no reconocida: ${arg}. Usa --help para ver las opciones.`);
    }
  }

  return options;
}

function assertFfmpegAvailable() {
  const check = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (check.error || check.status !== 0) {
    throw new Error(
      'FFmpeg no esta disponible en el PATH. Instalalo y asegurate de poder ejecutar "ffmpeg -version".'
    );
  }
}

async function collectImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectImages(fullPath)));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SUPPORTED_EXTENSIONS.has(ext)) {
        files.push(fullPath);
      }
    }
  }

  return files.sort();
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function isUpToDate(sourcePath, targetPath) {
  try {
    const [sourceStat, targetStat] = await Promise.all([stat(sourcePath), stat(targetPath)]);
    return targetStat.size > 0 && targetStat.mtimeMs >= sourceStat.mtimeMs;
  } catch {
    return false;
  }
}

function convertFile(sourcePath, targetPath, options) {
  const ffmpegArgs = [
    '-y',
    '-loglevel',
    'error',
    '-i',
    sourcePath,
    '-c:v',
    'libwebp',
    '-compression_level',
    '6',
  ];

  if (options.lossless) {
    ffmpegArgs.push('-lossless', '1');
  } else {
    ffmpegArgs.push('-quality', String(options.quality));
  }

  ffmpegArgs.push(targetPath);

  const result = spawnSync('ffmpeg', ffmpegArgs, { encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const stderr = (result.stderr || '').trim();
    throw new Error(stderr || `ffmpeg finalizo con codigo ${result.status}`);
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  assertFfmpegAvailable();

  let dirStat;
  try {
    dirStat = await stat(options.dir);
  } catch {
    throw new Error(`El directorio no existe: ${options.dir}`);
  }
  if (!dirStat.isDirectory()) {
    throw new Error(`La ruta indicada no es un directorio: ${options.dir}`);
  }

  const images = await collectImages(options.dir);
  if (images.length === 0) {
    console.log(`No se encontraron imagenes convertibles en: ${options.dir}`);
    return;
  }

  let converted = 0;
  let skipped = 0;
  let failed = 0;
  let totalSourceBytes = 0;
  let totalTargetBytes = 0;

  for (const sourcePath of images) {
    const parsed = path.parse(sourcePath);
    const targetPath = path.join(parsed.dir, `${parsed.name}.webp`);
    const relativeSource = path.relative(REPO_ROOT, sourcePath);
    const relativeTarget = path.relative(REPO_ROOT, targetPath);

    if (!options.force && (await isUpToDate(sourcePath, targetPath))) {
      skipped++;
      console.log(`[SKIP] ${relativeSource} (WebP actualizado)`);
      continue;
    }

    if (options.dryRun) {
      converted++;
      const deleteNote = options.deleteOriginals ? ' [eliminaria original]' : '';
      console.log(`[DRY-RUN] ${relativeSource} -> ${relativeTarget}${deleteNote}`);
      continue;
    }

    try {
      const sourceStat = await stat(sourcePath);
      convertFile(sourcePath, targetPath, options);
      const targetStat = await stat(targetPath);

      totalSourceBytes += sourceStat.size;
      totalTargetBytes += targetStat.size;
      converted++;

      const reduction =
        sourceStat.size > 0
          ? (((sourceStat.size - targetStat.size) / sourceStat.size) * 100).toFixed(1)
          : '0.0';

      console.log(
        `[OK] ${relativeSource} -> ${relativeTarget} (${formatBytes(sourceStat.size)} -> ${formatBytes(targetStat.size)}, -${reduction}%)`
      );

      if (options.deleteOriginals) {
        await unlink(sourcePath);
      }
    } catch (error) {
      failed++;
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[ERROR] ${relativeSource}: ${message}`);
    }
  }

  console.log('\nResumen:');
  console.log(`  Convertidas: ${converted}`);
  console.log(`  Omitidas:    ${skipped}`);
  console.log(`  Fallidas:    ${failed}`);

  if (!options.dryRun && totalSourceBytes > 0) {
    const saved = totalSourceBytes - totalTargetBytes;
    const savedPct = ((saved / totalSourceBytes) * 100).toFixed(1);
    console.log(
      `  Peso total:  ${formatBytes(totalSourceBytes)} -> ${formatBytes(totalTargetBytes)} (ahorro: ${formatBytes(saved)}, ${savedPct}%)`
    );
  }

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exitCode = 1;
});
