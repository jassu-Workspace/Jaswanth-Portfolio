"use client";
import { useEffect, useRef } from "react";
import { nextScale } from "@/lib/quality.mjs";

const COLS = 150;
const ROWS = 60;

// Full-screen pass: compass rings, tick marks and cross lines, drawn from distance fields.
const QUAD_VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const QUAD_FS = `#version 300 es
precision mediump float;
uniform vec2 res; uniform float t; uniform vec2 mouse; uniform float scroll;
out vec4 o;
vec4 acc = vec4(0.0);
void add(vec3 c, float a){ acc = vec4(c * a, a) + acc * (1.0 - a); }
float band(float d, float w, float px){ return 1.0 - smoothstep(w - px, w + px, abs(d)); }
void main(){
  float unit = min(res.x, res.y);
  vec2 p = 1.35 * (gl_FragCoord.xy - 0.5 * res) / unit;
  p -= vec2(mouse.x * 0.025, -0.12 - mouse.y * 0.018 + scroll * 0.12);
  p.y /= 0.86 + mouse.y * 0.05;
  float px = 2.0 / unit;
  float r = length(p), a = atan(p.y, p.x);
  vec3 sea = vec3(0.247, 0.463, 0.616), gold = vec3(0.765, 0.604, 0.290), ink = vec3(0.129, 0.251, 0.357);
  add(sea, 0.22 * band(r - 0.47, 0.009, px));
  add(sea, 0.30 * band(r - 0.50, 0.007, px) * step(0.55, fract(a * 11.459 + t * 0.55)));
  add(gold, 0.40 * band(r - 0.305, 0.007, px));
  add(gold, 0.40 * band(r - 0.275, 0.004, px) * step(0.7, fract(a * 5.73 - t * 0.5)));
  add(gold, 0.20 * exp(-abs(r - 0.305) * 38.0) * (0.55 + 0.45 * sin(a * 2.0 - t * 0.9)));
  add(sea, 0.16 * exp(-abs(r - 0.47) * 34.0) * (0.55 + 0.45 * sin(a * 3.0 + t * 0.7)));
  float s = sin(t * 0.1) * 0.04 + 0.785398;
  vec2 q = mat2(cos(s), -sin(s), sin(s), cos(s)) * p;
  float line = max(band(q.x, 0.0016, px) * step(abs(q.y), 0.36), band(q.y, 0.0016, px) * step(abs(q.x), 0.36));
  add(ink, 0.24 * line);
  o = acc;
}`;

// Particle ocean: every wave is computed on the GPU from the vertex index.
const SEA_VS = `#version 300 es
uniform vec2 res; uniform float t; uniform vec2 mouse; uniform float scroll; uniform float dpr;
out vec4 col;
void main(){
  float i = float(gl_VertexID % ${COLS}) / float(${COLS - 1});
  float j = float(gl_VertexID / ${COLS}) / float(${ROWS - 1});
  float x = (i - 0.5) * 34.0;
  float z = 2.0 + j * 22.0;
  float h = sin(x * 0.55 + t * 0.9) * 0.34 + sin(z * 0.7 - t * 1.15) * 0.28 + sin((x + z) * 0.3 + t * 0.5) * 0.42;
  vec2 m = vec2(mouse.x * 9.0, 6.0 - mouse.y * 5.0);
  float d = distance(vec2(x, z), m);
  h += sin(d * 2.4 - t * 4.0) * 0.45 * exp(-d * 0.42);
  float depth = z + 3.0;
  float f = 1.5;
  vec2 pos = vec2((x + mouse.x * 0.7) * f / (res.x / res.y), (h - 4.2 + scroll * 1.6) * f) / depth;
  gl_Position = vec4(pos.x, pos.y + 0.06, 0.0, 1.0);
  gl_PointSize = clamp(46.0 / depth, 1.8, 6.5) * dpr;
  vec3 c = mix(vec3(0.247, 0.463, 0.616), vec3(0.765, 0.604, 0.290), smoothstep(0.35, 0.95, h));
  float a = (1.0 - j * 0.85) * smoothstep(0.0, 0.08, i) * smoothstep(1.0, 0.92, i);
  col = vec4(c, a * 0.95);
}`;

const SEA_FS = `#version 300 es
precision mediump float;
in vec4 col; out vec4 o;
void main(){ float a = col.a * (1.0 - smoothstep(0.35, 0.5, length(gl_PointCoord - 0.5))); o = vec4(col.rgb * a, a); }`;

function build(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn("hero shader:", gl.getProgramInfoLog(program));
    return null;
  }
  const loc = (name: string) => gl.getUniformLocation(program, name);
  return { program, res: loc("res"), t: loc("t"), mouse: loc("mouse"), scroll: loc("scroll"), dpr: loc("dpr") };
}

export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!canvas || !gl) return; // The CSS background stays.

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let programs: ReturnType<typeof build>[] = [];
    let raf = 0;
    let visible = true;
    let scale = 1;
    let dpr = 1;
    let last = 0;
    let sum = 0;
    let count = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (ms: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      gl.clear(gl.COLOR_BUFFER_BIT);
      programs.forEach((p, index) => {
        if (!p) return;
        gl.useProgram(p.program);
        gl.uniform2f(p.res, canvas.width, canvas.height);
        gl.uniform1f(p.t, ms / 1000);
        gl.uniform2f(p.mouse, mouse.x, mouse.y);
        gl.uniform1f(p.scroll, Math.min(window.scrollY / window.innerHeight, 1.5));
        gl.uniform1f(p.dpr, dpr);
        gl.drawArrays(index === 0 ? gl.TRIANGLES : gl.POINTS, 0, index === 0 ? 3 : COLS * ROWS);
      });
    };

    const frame = (ms: number) => {
      if (last) {
        sum += Math.min(ms - last, 100);
        if (++count === 60) {
          const next = nextScale(scale, sum / count);
          sum = count = 0;
          if (next !== scale) {
            scale = next;
            resize();
          }
        }
      }
      last = ms;
      draw(ms);
      raf = requestAnimationFrame(frame);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      last = sum = count = 0;
      if (still) draw(4000);
      else if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const init = () => {
      programs = [build(gl, QUAD_VS, QUAD_FS), build(gl, SEA_VS, SEA_FS)];
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      resize();
      sync();
      canvas.style.opacity = "1";
    };

    const onPointer = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (programs.length) sync();
    });
    const sizes = new ResizeObserver(() => {
      if (!programs.length) return;
      resize();
      if (still) draw(4000);
    });
    const start = () => {
      init();
      observer.observe(canvas);
      sizes.observe(canvas);
    };
    // Compile shaders when the browser is free, so the intro hand-off stays smooth.
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(start, { timeout: 900 }) : window.setTimeout(start, 200);

    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", init);
    document.addEventListener("visibilitychange", sync);
    if (!still) window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      cancelAnimationFrame(raf);
      observer.disconnect();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", init);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onPointer);
      programs.forEach((p) => p && gl.deleteProgram(p.program));
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="h-full w-full opacity-0 transition-opacity duration-700" />;
}
