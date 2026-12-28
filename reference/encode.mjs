// Node-only export. Each rendered frame goes directly into the video encoder.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { paint } from './scene.mjs';

const WIDTH = 960, HEIGHT = 540, FRAMES = 360;
const radii = [50, 100, 150];
const fonts = new Map();

export function makeFrame() {
  for (const style of ['Regular', 'Bold']) {
    if (fonts.has(style)) continue;
    const path = fileURLToPath(new URL('./fonts/NotoSansSC-' + style + '.ttf', import.meta.url));
    const font = GlobalFonts.registerFromPath(path, 'Noto Sans SC');
    if (!font) throw Error('载入 Noto Sans SC ' + style + ' 失败');
    fonts.set(style, font);
  }
  const canvas = createCanvas(WIDTH, HEIGHT);
  return { canvas, ctx: canvas.getContext('2d') };
}

export function videoPath(radius, showAnswer) {
  const suffix = showAnswer ? '' : '-hidden';
  return fileURLToPath(new URL('./video/cycloid-' + radius + suffix + '.mp4', import.meta.url));
}

export function parseVideoArgs(args, allowFile = false) {
  let radius, output, showAnswer = true;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (/^(50|100|150)$/.test(arg) && radius === undefined) radius = Number(arg);
    else if (arg === '--hidden' && showAnswer) showAnswer = false;
    else if (allowFile && arg === '--file' && !output && args[i + 1]) output = resolve(args[++i]);
    else throw RangeError('参数格式为 [50|100|150] [--hidden]' + (allowFile ? ' [--file 文件]' : ''));
  }
  radius ??= 100;
  return { radius, showAnswer, output: output ?? videoPath(radius, showAnswer) };
}

export async function render({ radius = 100, showAnswer = true, output, onProgress } = {}) {
  if (!radii.includes(radius)) throw RangeError('半径只能为 50、100 或 150');
  if (typeof showAnswer !== 'boolean') throw TypeError('showAnswer 必须为布尔值');
  if (typeof output !== 'string' || !output.trim()) throw TypeError('需要视频输出路径');
  if (onProgress !== undefined && typeof onProgress !== 'function') throw TypeError('onProgress 应为函数');
  const { ctx } = makeFrame();
  const target = resolve(output);
  await mkdir(dirname(target), { recursive: true });
  // Keep an existing good file intact on failure or interrupted rendering.
  const partial = target + '.' + randomUUID() + '.part';
  const ffmpeg = spawn(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-filter_threads', '2',
    '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', '960x540',
    '-framerate', '30', '-i', 'pipe:0', '-an', '-map_metadata', '-1',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-tune', 'animation',
    '-g', '30', '-crf', '15', '-movflags', '+faststart', '-f', 'mp4', '-n', partial,
  ], { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });

  let spawnError, diagnostics = '';
  ffmpeg.on('error', error => { spawnError = error; });
  ffmpeg.stderr.on('data', chunk => { diagnostics = (diagnostics + chunk).slice(-1500); });
  const exit = new Promise(done => ffmpeg.once('close', code => done(code)));
  async function* pixels() {
    for (let i = 0; i < FRAMES; i++) {
      paint(ctx, i, radius, showAnswer);
      const rgba = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
      yield Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
      onProgress?.(i + 1);
    }
  }
  try {
    // pipeline applies backpressure, keeping the 360-frame stream out of memory.
    let writeError;
    try { await pipeline(pixels(), ffmpeg.stdin); }
    catch (err) { writeError = err; if (!ffmpeg.killed) ffmpeg.kill(); }
    const code = await exit;
    if (spawnError) throw Error('无法启动 FFmpeg，请检查 PATH 或 FFMPEG_PATH');
    if (writeError && !['EPIPE', 'ERR_STREAM_PREMATURE_CLOSE'].includes(writeError.code)) throw writeError;
    if (code !== 0 || writeError) {
      throw Error('FFmpeg 编码失败。' + diagnostics.replaceAll(partial, '<mp4>').trim());
    }
    await rename(partial, target);
    return target;
  } finally {
    await rm(partial, { force: true });
  }
}

if (import.meta.main ?? (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    const options = parseVideoArgs(process.argv.slice(2));
    await render(options);
    console.log('已导出 ' + basename(options.output) + ' · 960×540 · 360 帧 · 30 fps · 12 秒 · 无音轨');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
