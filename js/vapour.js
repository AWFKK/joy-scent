// Slow scent vapour drawn over a photo. Each plume follows a cubic curve given in
// image coordinates (0 to 1), so it stays on the outlet of the device at any crop.
const VAPOUR_VERTEX = `
attribute vec2 p;
varying vec2 v;
void main() { v = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const VAPOUR_FRAGMENT = `
precision highp float;
varying vec2 v;
uniform float time;
uniform float gain;
uniform vec4 crop;
uniform vec2 a0, b0, c0, d0, w0;
uniform vec2 a1, b1, c1, d1, w1;
uniform float second;
const float RATIO = 1.7778;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, k = 0.5;
  for (int i = 0; i < 4; i++) { s += k * noise(p); p = p * 2.03 + 17.1; k *= 0.5; }
  return s;
}
vec2 curve(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
  float u = 1.0 - t;
  return u * u * u * a + 3.0 * u * u * t * b + 3.0 * u * t * t * c + t * t * t * d;
}
float plume(vec2 q, vec2 a, vec2 b, vec2 c, vec2 d, vec2 w, float seed) {
  vec2 r = vec2(RATIO, 1.0);
  a *= r; b *= r; c *= r; d *= r;
  float best = 9.0, along = 0.0, side = 0.0, run = 0.0, walked = 0.0;
  vec2 from = a;
  for (int i = 1; i <= 24; i++) {
    vec2 to = curve(a, b, c, d, float(i) / 24.0);
    vec2 e = to - from, f = q - from;
    float len = length(e);
    float h = clamp(dot(f, e) / (len * len), 0.0, 1.0);
    float dist = length(f - e * h);
    if (dist < best) {
      best = dist;
      along = (float(i) - 1.0 + h) / 24.0;
      side = (e.x * f.y - e.y * f.x) / len;
      run = walked + h * len;
    }
    walked += len;
    from = to;
  }
  float width = mix(w.x, w.y, pow(along, 0.7));
  float flow = run * 5.0 - time * 0.22;
  float bend = (fbm(vec2(flow * 0.9, seed)) - 0.47) * 2.4 * smoothstep(0.0, 0.3, along);
  float x = side / width + bend;
  float body = exp(-x * x * 1.3);
  float warp = fbm(vec2(x * 0.9 + seed, flow * 1.2 + time * 0.05));
  float strand = 1.0 - abs(2.0 * fbm(vec2(x * 1.5 + warp * 2.2, flow * 0.8 + seed)) - 0.95);
  strand = pow(clamp(strand, 0.0, 1.0), 5.0);
  float fade = smoothstep(0.0, 0.03, along) * (1.0 - smoothstep(0.55, 1.0, along));
  return body * mix(0.22, 1.0, strand) * fade;
}
void main() {
  vec2 q = (crop.xy + v * crop.zw) * vec2(RATIO, 1.0);
  float s = plume(q, a0, b0, c0, d0, w0, 3.7);
  if (second > 0.5) s += plume(q, a1, b1, c1, d1, w1, 11.3);
  s = clamp(s * gain, 0.0, 1.0);
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.88) * s, s);
}`;

function createVapour(canvas, plumes, focus) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !plumes || !plumes.length) return null;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VAPOUR_VERTEX], [gl.FRAGMENT_SHADER, VAPOUR_FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "p"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  plumes.slice(0, 2).forEach((plume, n) => {
    ["a", "b", "c", "d"].forEach((key, i) => gl.uniform2fv(at(key + n), plume.path[i]));
    gl.uniform2fv(at(`w${n}`), plume.width);
  });
  gl.uniform1f(at("second"), plumes.length > 1 ? 1 : 0);
  gl.uniform1f(at("gain"), 0.62);

  let frame = 0;
  let last = 0;

  // Same maths as background-size: cover, so the plume and the photo share one crop.
  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(1, 960 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const ratio = width / height / (16 / 9);
    const w = Math.min(1, ratio);
    const h = Math.min(1, 1 / ratio);
    gl.uniform4f(at("crop"), (1 - w) * focus, (1 - h) * 0.5, w, h);
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return;
    last = now;
    gl.uniform1f(at("time"), 20 + (now / 1000) % 3600);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    start() {
      if (frame) return;
      resize();
      frame = requestAnimationFrame(draw);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    resize,
  };
}
