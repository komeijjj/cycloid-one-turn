// 以模型长度单位验算轨迹，在编码前的 RGBA 画布上核对关键视觉状态。
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { motion, paint, project, regions } from '../reference/scene.mjs';
import { makeFrame } from '../reference/encode.mjs';

const input = async name => JSON.parse(await readFile(new URL('../inputs/' + name, import.meta.url), 'utf8'));
const { default: selected, values } = await input('radii.json');
const palette = await input('palette.json');
assert.deepEqual(values, [50, 100, 150]);
assert.equal(selected, 100);
assert.deepEqual(motion(165), motion(165, selected));
const { canvas, ctx } = makeFrame();
const { width, height } = canvas;
assert.deepEqual([width, height], [960, 540]);
const full = [0, 0, width, height];
const pixels = (box = full) => Buffer.from(ctx.getImageData(...box).data);
const redraw = (f, r, reveal = true) => paint(ctx, f, r, reveal);
const csv = ['半径,帧号,转角_弧度,轮心路程,红点横坐标,红点高度,弧长基准,弧长实测,累计弦长,弦长绝对误差,轮缘半径绝对误差,投影半径绝对误差_px'];
const shots = new Map();
const EPS = 1e-8;
const near = (actual, expected, what) =>
  assert.ok(Math.abs(actual - expected) <= EPS, what + ' 预期 ' + expected + '，实测 ' + actual);
const color = (x, y) => '#' + pixels([Math.round(x), Math.round(y), 1, 1]).subarray(0, 3).toString('hex').toUpperCase();
const total = [0, 30, 165, 300, 359];

console.log('画布预期 960×540，实测 ' + width + '×' + height + '。默认半径预期 100，实测 ' + selected + '。');
for (const r of values) {
  let previous = motion(0, r), path = 0, worstRing = 0, worstChord = 0;
  const start = project(0, r);
  const scale = start.radius / r;
  assert.ok(scale > 0);
  for (let f = 0; f < 360; ++f) {
    const m = motion(f, r), p = project(f, r);
    const at = 'R=' + r + ' 帧 ' + f + ' ';
    const theta = Math.min(270, Math.max(0, f - 30)) * Math.PI / 135;
    const arc = 8 * r * Math.sin(theta / 4) ** 2;
    near(m.theta, theta, at + '转角');
    near(m.cx, r * theta, at + '轮心前进');
    near(m.x, r * (theta - Math.sin(theta)), at + '红点横坐标');
    near(m.y, 2 * r * Math.sin(theta / 2) ** 2, at + '高度');
    near(m.arc, arc, at + '路程');
    assert.ok(m.arc >= previous.arc && m.x >= previous.x && m.y >= 0 && m.y <= 2 * r, at + '运动范围');
    const ringError = Math.abs(Math.hypot(m.x - m.cx, m.y - r) - r);
    const screenError = Math.abs(Math.hypot(p.x - p.cx, p.y - p.cy) - p.radius);
    worstRing = Math.max(worstRing, ringError);
    near(ringError, 0, at + '轮缘距离误差');
    near(screenError, 0, at + '屏幕半径误差');
    near(p.radius, start.radius, at + '半径投影');
    near(p.cx, start.cx + scale * m.cx, at + '轮心投影');
    near(p.cy, start.cy, at + '水平滚动');
    near(p.x, start.x + scale * m.x, at + '红点投影横坐标');
    near(p.y, start.y - scale * m.y, at + '红点投影纵坐标');
    assert.ok(p.cx >= p.radius && p.cx + p.radius < width && p.cy >= p.radius && p.cy + p.radius < height, at + '整轮在画内');
    // 独立累加红点相邻位置的直线距离，不向弦长计算传入解析弧长。
    path += Math.hypot(m.x - previous.x, m.y - previous.y);
    const delta = Math.abs(path - m.arc);
    worstChord = Math.max(worstChord, delta);
    assert.ok(delta < 0.01, at + '弦长误差必须小于 0.01，实测 ' + delta);
    csv.push([r, f, theta, m.cx, m.x, m.y, arc, m.arc, path, delta, ringError, screenError].join(','));
    previous = m;

    redraw(f, r);
    assert.equal(color(p.cx, p.cy), palette.center, at + '轮心色');
    assert.equal(color(p.x, p.y), palette.rimPoint, at + '红点色');
    if (r === selected && [30, 165, 300].includes(f)) {
      shots.set('frame-' + String(f).padStart(3, '0') + '.png', canvas.toBuffer('image/png'));
    }
  }
  for (const f of total) {
    const m = motion(f, r);
    const fraction = f <= 30 ? 0 : f === 165 ? 0.5 : 1;
    near(m.y, fraction === 0.5 ? 2 * r : 0, '关键帧高度');
    near(m.x, m.cx, '关键帧垂直对齐');
    near(m.arc, 8 * fraction * r, '关键帧弧长');
    near(m.cx, 2 * Math.PI * fraction * r, '关键帧轮心路程');
  }
  console.log('R=' + r + ' 预期 360 帧两点颜色正确且在圆周上的点半径误差 ≤ ' + EPS +
    '，实测 360 帧通过，最大误差 ' + worstRing.toExponential(3));
  console.log('  半圈预期高度 ' + 2*r + '、路程 ' + 4*r + '，实测 ' + motion(165,r).y + '、' + motion(165,r).arc +
    '。整圈预期轮心 ' + (2*Math.PI*r).toFixed(6) + '、红点 ' + 8*r + '，实测 ' + previous.cx.toFixed(6) + '、' + previous.arc);
  console.log('  逐帧弦长和 ' + path.toFixed(8) + '，预期误差 < 0.01，实测最大 ' + worstChord.toFixed(8));

  redraw(165, r);
  const held = pixels();
  redraw(165, r);
  assert.ok(held.equals(pixels()), '重复渲染同帧时像素漂移');
  for (const f of [359, 299, 200, 25, 165]) redraw(f, r);
  assert.ok(held.equals(pixels()), '乱序寻帧未还原同帧');
  for (const f of [165, 300]) {
    redraw(f, r);
    const visible = pixels(), readout = pixels(regions.readout), caption = pixels(regions.caption);
    redraw(f, r, false);
    assert.ok(!readout.equals(pixels(regions.readout)), '隐藏后路程区没有变化');
    assert.ok(!caption.equals(pixels(regions.caption)), '隐藏后结论字幕没有变化');
    assert.doesNotMatch(motion(f, r, false).caption, /[0-9π]/u, '隐藏状态的旁注泄露答案');
    const p = project(f, r);
    assert.equal(color(p.x, p.y), palette.rimPoint);
    assert.equal(color(p.cx, p.cy), palette.center);
    if (f === 300 && r === selected) shots.set('frame-300-hidden.png', canvas.toBuffer('image/png'));
    redraw(f, r);
    assert.ok(visible.equals(pixels()), '再次显示后未恢复同帧');
  }
  console.log('  重绘、逆序寻帧、显隐复原，预期与原帧逐像素一致，实测一致。隐藏时读数及结论字幕均已变化。');
}

const invalid = [
  ...[-1, 360, 17.5, NaN, Infinity, '165', null].map(f => [f, 100]),
  ...[-1, 0, 75, 151, 100.1, NaN, Infinity, '100', null, true].map(r => [30, r])
];
let refused = 0;
for (const args of invalid) {
  for (const fn of [motion, project, redraw]) {
    assert.throws(() => fn(...args), RangeError);
    refused++;
  }
}
console.log('非法输入预期拒绝 ' + invalid.length * 3 + ' 次，实测 RangeError ' + refused + ' 次。');
assert.equal(csv.length, 1081);
assert.equal(shots.size, 4);
const out = new URL('../evidence/', import.meta.url);
await mkdir(out, { recursive: true });
for (const [name, data] of shots) await writeFile(new URL(name, out), data);
await writeFile(new URL('measurements.csv', out), '\uFEFF' + csv.join('\r\n') + '\r\n');
console.log('通过。evidence/ 已写入 ' + shots.size + ' 张关键图和 ' + (csv.length - 1) + ' 行测量数据。');
