// 两个坐标系共用同一帧时钟。motion 的原点是初始触地点，y 轴向上。
export const TAU = Math.PI * 2;
const PAPER = '#FBF9F2', INK = '#172E34', TEAL = '#007D7C', RED = '#D94627';
const MUTED = '#53686B', GRID = '#D8E0DA';
const RAD = 102, BASE = 350, LEFT = 480 - Math.PI * RAD;
export const regions = {
  caption: [510, 445, 420, 75],
  readout: [28, 443, 436, 51]
};

function narration(frame, r, showAnswer) {
  if (frame < 90) return '红点从地面出发。\n猜猜半圈后它会在哪里？';
  if (frame < 165) return '轮心走直线，红点沿曲线上升。\n留意红点靠近顶端时的速度。';
  // 到顶只有一帧，回顾字幕保持两秒，轮子继续匀速滚动。
  if (frame < 225) return '半圈时，红点到达最高处。\n' +
    (showAnswer ? '高度为 2R，路程为 4R。' : '猜猜半圈时两点各走了多远？');
  if (frame < 300) return '红点接近地面，逐渐减速。\n比较两条轨迹的长度。';
  if (!showAnswer) return '红点再次触地，轮子滚完一圈。\n红点比轮心多走了多少？';
  return '轮心走了 2πR，红点走了 8R。\n红点多走了 (8 − 2π)R ≈ ' + ((8 - TAU) * r).toFixed(2) + '。';
}

export function motion(frame, r = 100, showAnswer = true) {
  if (!Number.isInteger(frame) || frame < 0 || frame > 359) throw new RangeError('帧号必须为 0 至 359 的整数');
  if (![50, 100, 150].includes(r)) throw new RangeError('半径只能取 50、100 或 150');
  const u = Math.max(0, Math.min(1, (frame - 30) / 270));
  const theta = u * TAU;
  // 在三个标志位使用精确边界，消除三角函数舍入造成的伪偏移。
  const cx = r * theta;
  const x = u === 0 || u === 0.5 || u === 1 ? cx : r * (theta - Math.sin(theta));
  const y = r * (1 - Math.cos(theta));
  const arc = u === 0.5 ? 4 * r : 4 * r * (1 - Math.cos(theta / 2));
  const stage = frame < 30 ? '起点' : frame < 165 ? '上升' : frame < 225 ? '半圈回顾' : frame < 300 ? '下降' : '回到地面';
  return {u, theta, cx, x, y, arc, stage, caption: narration(frame, r, showAnswer)};
}

// 课堂投影统一采用一圈的视野。换半径时改变每单位长度的像素数。
function toScreen(m, r) {
  const scale = RAD / r;
  return {cx: LEFT + m.cx * scale, cy: BASE - RAD, x: LEFT + m.x * scale, y: BASE - m.y * scale, radius: RAD};
}

export function project(frame, r = 100) {
  return toScreen(motion(frame, r), r);
}

export function paint(c, frame, r = 100, showAnswer = true) {
  const m = motion(frame, r, showAnswer);
  const {cx, cy, x, y} = toScreen(m, r);
  const rectangle = (left, top, width, height, color) => {
    c.fillStyle = color;
    c.fillRect(left, top, width, height);
  };
  const stroke = (color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const line = (x1, y1, x2, y2, color, width = 1) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    stroke(color, width);
  };
  const circle = (a, b, radius, color, width = 0) => {
    c.beginPath();
    c.arc(a, b, radius, 0, TAU);
    if (width) stroke(color, width);
    else { c.fillStyle = color; c.fill(); }
  };
  const label = (text, a, b, size, color = INK, weight = 400, align = 'left') => {
    c.font = weight + ' ' + size + 'px "Noto Sans SC", sans-serif';
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(text, a, b);
  };

  c.save();
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.setLineDash([]);
  rectangle(0, 0, 960, 540, PAPER);
  label('摆线的一圈', 34, 55, 34, INK, 700);
  line(226, 26, 226, 57, '#B4C4BD', 1.5);
  label('红点比轮心多走了多少？', 248, 50, 22);
  label('半径', 618, 49, 17, MUTED);
  label('R = ' + r, 666, 50, 22, INK, 700);
  line(779, 27, 779, 55, '#B4C4BD');
  label('转角', 801, 49, 17, MUTED);
  label((m.u * 360).toFixed(0) + '°', 923, 53, 30, TEAL, 700, 'right');
  line(36, 79.5, 924, 79.5, '#A8BDB6');

  // 地面刻度表示轮心前进的距离。虚线标示圆心轨道和最高点。
  for (let i = 0; i <= 8; i++) {
    const a = LEFT + i * TAU * RAD / 8;
    line(a, 113, a, BASE, i % 2 ? '#E8EBE4' : GRID);
  }
  for (let i = 0; i < 4; i++) {
    const b = BASE - 2 * RAD + i * RAD / 2;
    if (!(i % 2)) c.setLineDash([4, 6]);
    line(51, b, 924, b, i % 2 ? '#E8EBE4' : '#ADBFBB');
    c.setLineDash([]);
  }
  label('2R', 43, 152, 16, MUTED, 700, 'right');
  label('R', 43, 254, 16, MUTED, 700, 'right');
  line(36, BASE, 924, BASE, INK, 2);
  for (let i = 0; i < 55; i++) line(48 + i * 16, 353, 42 + i * 16, 359, '#96ABA7');
  ['起点', '1/4 圈', '半圈', '3/4 圈', '一圈'].forEach((text, i) => {
    const a = LEFT + i * TAU * RAD / 4;
    const at = Math.abs(m.u - i / 4) < 0.033;
    label(text, a, 383, 16, at ? TEAL : MUTED, at ? 700 : 400, 'center');
  });

  // 随轮旋转的辐条与轮缘刻线。地面投影处始终与轮缘相切。
  circle(cx, cy, RAD, '#007D7C10');
  circle(cx, cy, RAD - 2, '#316966', 4);
  circle(cx, cy, RAD - 11, '#6B9994', 1.5);
  for (let i = 0; i < 48; i++) {
    const a = m.theta + i * TAU / 48;
    const dx = -Math.sin(a), dy = Math.cos(a);
    if (!(i % 6)) line(cx, cy, cx + dx * 90, cy + dy * 90, '#8FB4AD', 2);
    const k = i % 3 ? 96 : 93;
    line(cx + k * dx, cy + k * dy, cx + 99 * dx, cy + 99 * dy, '#508980', i % 3 ? 1 : 2);
  }
  // 顺时针方向标；保持在轮缘外，不覆盖红点。
  c.beginPath();
  c.arc(cx, cy, 118, -2.02, -1.16);
  stroke(TEAL, 2.5);
  const ax = cx + 118 * Math.cos(-1.16), ay = cy + 118 * Math.sin(-1.16);
  line(ax - 10, ay + 1, ax, ay, TEAL, 2.5);
  line(ax, ay, ax - 6, ay - 8, TEAL, 2.5);

  if (m.u > 0) {
    line(LEFT, cy, cx, cy, TEAL, 4);
    circle(LEFT, cy, 4.5, TEAL);
  }
  line(cx, cy, x, y, INK, 2.5);
  // 每次直接由帧号重建轨迹，不依赖上一次绘制，支持任意顺序寻帧。
  if (m.u > 0) {
    c.beginPath();
    c.moveTo(LEFT, BASE);
    const steps = Math.min(frame - 30, 270);
    for (let i = 1; i <= steps; i++) {
      const a = i / 270 * TAU;
      c.lineTo(LEFT + RAD * (a - Math.sin(a)), BASE - RAD * (1 - Math.cos(a)));
    }
    stroke(RED, 4.5);
    circle(LEFT, BASE, 4.5, RED);
  }
  circle(cx, cy, 10, PAPER);
  circle(cx, cy, 7, TEAL);
  circle(x, y, 12, PAPER);
  circle(x, y, 9, RED);

  // 两个累积路程条使用相同的比例尺，完整红点路程 8R 对应满宽。
  line(36, 399.5, 924, 399.5, '#A8BDB6');
  const readout = (a, color, text, distance) => {
    circle(a + 6, 427, 5, color);
    label(text, a + 21, 434, 19, color, 700);
    label(showAnswer ? distance.toFixed(2) : '？', a, 483, 38, INK, 700);
    rectangle(a, 502, 188, 5, GRID);
    if (showAnswer) rectangle(a, 502, 188 * distance / (8 * r), 5, color);
  };
  readout(36, TEAL, '轮心路程', m.cx);
  readout(260, RED, '红点路程', m.arc);
  line(480, 419, 480, 509, '#B4C4BD');
  label(m.stage, 515, 434, 19, TEAL, 700);
  const [first, second] = m.caption.split('\n');
  label(first, 515, 470, 21, INK, 400);
  label(second, 515, 504, 21, frame >= 300 && showAnswer ? RED : INK, 700);
  c.restore();
}
