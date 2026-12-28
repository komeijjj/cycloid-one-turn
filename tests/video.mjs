// Decode the full file with FFmpeg. Retain five RGB samples, plus every frame's PTS.
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { makeFrame, parseVideoArgs } from '../reference/encode.mjs';
import { paint, project, regions } from '../reference/scene.mjs';

const W = 960, H = 540, frameBytes = W * H * 3;
const samples = [0, 30, 165, 300, 359];
const binary = process.env.FFMPEG_PATH || 'ffmpeg';

function decode(file) {
  const select = samples.map(f => 'eq(n\\,' + f + ')').join('+');
  const result = spawnSync(binary, [
    '-nostdin', '-hide_banner', '-nostats', '-loglevel', 'info', '-xerror',
    '-threads', '3', '-filter_threads', '2', '-i', file, '-map', '0:v:0',
    '-vf', 'showinfo=checksum=0,select=' + select,
    '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1',
  ], { windowsHide: true, timeout: 90000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw Error('无法完成 FFmpeg 解码。请检查 PATH 或 FFMPEG_PATH 与版本');
  assert.equal(result.status, 0, 'FFmpeg 不能完整解码该文件，请检查视频是否存在或已损坏');
  const log = result.stderr.toString('utf8');
  const input = log.split('Stream mapping:')[0];
  const streams = input.match(/^\s*Stream #0:\d+[^\n]*/gm) ?? [];
  assert.match(input, /Input #0, [^\n]*mp4\b/, '需要 MP4 封装');
  assert.match(input, /Duration: 00:00:12\.00,/, '容器时长偏离 12 秒');
  assert.equal(streams.length, 1, '只允许一条视频流，不能包含音频或其他轨道');
  assert.match(streams[0], /Video: h264\b.*\byuv420p\b.*\b960x540\b.*\b30 fps\b/, '视频格式不符');
  const clock = log.match(/config in time_base:\s*(\d+)\/(\d+),\s*frame_rate: 30\/1\b/);
  assert.ok(clock, '无法核实 30 fps 的时间基准');
  const times = [...log.matchAll(/\bn:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:/g)];
  assert.equal(times.length, 360, '实际解码帧数有误');
  for (const [i, [, index, pts]] of times.entries()) {
    assert.equal(Number(index), i, '帧序号不连续');
    assert.equal(Number(pts) * Number(clock[1]) * 30, i * Number(clock[2]), '帧时间戳漂移 ' + i);
  }
  assert.equal(result.stdout.length, frameBytes * samples.length, '抽取的 RGB 样本不完整');
  console.log('PASS MP4 · H.264 yuv420p · 960×540 · 30 fps · 360 帧 · 12.00 秒 · 0 音轨 · 逐帧时间戳连续');
  return result.stdout;
}

// Compare the lossy decoded RGB with the corresponding uncompressed RGBA canvas.
function mae(rgb, rgba, [left, top, w, h] = [0, 0, W, H]) {
  let sum = 0;
  for (let y = top; y < top + h; y++) {
    for (let x = left; x < left + w; x++) {
      const j = y * W + x;
      for (let c = 0; c < 3; c++) sum += Math.abs(rgb[j * 3 + c] - rgba[j * 4 + c]);
    }
  }
  return sum / (3 * w * h);
}

function markCount(rgb, x, y, red) {
  let count = 0;
  for (let j = Math.round(y) - 8; j <= Math.round(y) + 8; j++) {
    for (let i = Math.round(x) - 8; i <= Math.round(x) + 8; i++) {
      const pos = (j * W + i) * 3;
      const r = rgb[pos], g = rgb[pos + 1], b = rgb[pos + 2];
      if (red ? r - g > 65 && r - b > 60 : g - r > 40 && b - r > 28) count++;
    }
  }
  return count;
}

function verify() {
  const options = parseVideoArgs(process.argv.slice(2), true);
  const { radius, showAnswer, output } = options;
  const { ctx } = makeFrame();
  const decoded = decode(output);
  console.log('核对半径 ' + radius + '，答案' + (showAnswer ? '显示' : '隐藏'));
  console.log('RGB 平均绝对误差须低于全帧 6、字幕及读数 10、两处标记 24。按半径标签和距离读数核对导出设置。');
  for (const [i, frame] of samples.entries()) {
    const rgb = decoded.subarray(i * frameBytes, (i + 1) * frameBytes);
    function source(r, visible) {
      paint(ctx, frame, r, visible);
      return ctx.getImageData(0, 0, W, H).data;
    }
    const rgba = source(radius, showAnswer);
    const global = mae(rgb, rgba), caption = mae(rgb, rgba, regions.caption);
    const readout = mae(rgb, rgba, regions.readout);
    assert.ok(global < 6 && caption < 10 && readout < 10, '第 ' + frame + ' 帧和源画布不一致');
    const p = project(frame, radius);
    assert.ok(markCount(rgb, p.x, p.y, true) >= 50, '第 ' + frame + ' 帧缺少轮缘朱红点');
    assert.ok(markCount(rgb, p.cx, p.cy, false) >= 40, '第 ' + frame + ' 帧缺少青色轮心');
    for (const [x, y] of [[p.x, p.y], [p.cx, p.cy]]) {
      const box = [Math.round(x) - 10, Math.round(y) - 10, 21, 21];
      assert.ok(mae(rgb, rgba, box) < 24, '第 ' + frame + ' 帧的轮缘标记或轮心偏离源画布');
    }
    let detail = '';
    if (frame >= 165) {
      const controls = [mae(rgb, source(radius, !showAnswer), regions.readout)];
      // The radius in the header must still change with the answers hidden.
      const badge = [663, 21, 112, 41];
      const badgeError = mae(rgb, rgba, badge);
      for (const r of [50, 100, 150]) {
        if (r === radius) continue;
        const other = source(r, showAnswer);
        assert.ok(badgeError + 0.2 < mae(rgb, other, badge), '第 ' + frame + ' 帧半径标签与所选半径不符');
        if (showAnswer) controls.push(mae(rgb, other, regions.readout));
      }
      const closestOther = Math.min(...controls);
      assert.ok(readout + 0.2 < closestOther, '第 ' + frame + ' 帧的距离读数与所选半径或显隐状态不符');
      detail = ' · 其他读数最小误差 ' + closestOther.toFixed(2);
    }
    console.log('PASS 帧 ' + frame + ' · 全帧 ' + global.toFixed(2) + ' · 字幕 ' +
      caption.toFixed(2) + ' · 读数 ' + readout.toFixed(2) + detail);
  }
}

try { verify(); }
catch (error) {
  console.error('FAIL ' + error.message);
  process.exitCode = 1;
}
