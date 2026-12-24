"use client";

import { useEffect, useRef, useState } from "react";


export type StippleMode = "marble" | "stipple" | "ordered" | "halftone" | "pointillist" | "jitter";

export interface StippleTypeProps {
  text?: string;
  /** Four ink colors from brightest highlight band to deepest shadow band. */
  colors?: [string, string, string, string];
  /** Optional container background CSS value (defaults to transparent). */
  background?: string;
  /** Computed font family passed to the mask canvas. */
  fontFamily?: string;
  fontWeight?: number | string;
  /** CSS font-size for the rendered text (auto-clamped to fit container width). */
  fontSize?: string;
  /** Letter spacing in em units. */
  letterSpacing?: number;
  /** Ambient flow speed of the marbled ink. */
  speed?: number;
  /** Spatial frequency of the marbling bands. */
  scale?: number;
  /** Domain-warp fold intensity (higher = tighter swirls). */
  warp?: number;
  /** 0..1 grain / dot breakup amount. */
  stippleAmount?: number;
  /** Surface breakup mode. */
  mode?: StippleMode;
  /** Enable pointer ink stirring and click-to-drop ripples. */
  interactive?: boolean;
  /** Play a left-to-right stipple-into-ink reveal when mounted. */
  reveal?: boolean;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
}

const DEFAULT_COLORS: [string, string, string, string] = ["#F5F5F5", "#B5B5B5", "#4D4D4D", "#121212"];

const MODE_INDEX: Record<StippleMode, number> = {
  marble: 0,
  stipple: 1,
  ordered: 2,
  halftone: 3,
  pointillist: 4,
  jitter: 5,
};

const MAX_STIRS = 24;
const MAX_DROPS = 6;

const VERT_SRC = /* glsl */ `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = /* glsl */ `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_mask;
uniform vec2 u_res;
uniform float u_time;
uniform float u_speed;
uniform float u_scale;
uniform float u_warp;
uniform float u_stipple;
uniform float u_reveal;
uniform int u_mode;

uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

// x, y = uv pos; z, w = velocity direction (scaled by life)
uniform vec4 u_stirPos[${MAX_STIRS}];
uniform vec4 u_stirVel[${MAX_STIRS}];

// x, y = uv pos; z = age (0..1); w = active strength
uniform vec4 u_drops[${MAX_DROPS}];

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = ROT * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float bayer4(vec2 p) {
  vec2 m = mod(floor(p), 4.0);
  float x = m.x;
  float y = m.y;
  float v = 0.0;
  if (y < 0.5) {
    v = x < 0.5 ? 0.0 : x < 1.5 ? 8.0 : x < 2.5 ? 2.0 : 10.0;
  } else if (y < 1.5) {
    v = x < 0.5 ? 12.0 : x < 1.5 ? 4.0 : x < 2.5 ? 14.0 : 6.0;
  } else if (y < 2.5) {
    v = x < 0.5 ? 3.0 : x < 1.5 ? 11.0 : x < 2.5 ? 1.0 : 9.0;
  } else {
    v = x < 0.5 ? 15.0 : x < 1.5 ? 7.0 : x < 2.5 ? 13.0 : 5.0;
  }
  return (v + 0.5) / 16.0;
}

float patternMask(float val, vec2 px, float amount) {
  if (amount <= 0.001 || u_mode == 0) return val;

  float t = 0.0;
  if (u_mode == 1) {
    // Organic stipple grain
    float n1 = hash21(floor(px * 0.85));
    float n2 = noise(px * 0.35);
    t = mix(n1, n2, 0.35);
  } else if (u_mode == 2) {
    // Ordered Bayer dither matrix
    t = bayer4(px * 0.5);
  } else if (u_mode == 3) {
    // Classic angled print halftone screen
    vec2 r = mat2(0.707, -0.707, 0.707, 0.707) * (px * 0.22);
    vec2 cell = fract(r) - 0.5;
    t = clamp(length(cell) * 1.414, 0.0, 1.0);
  } else if (u_mode == 4) {
    // Pointillist jittered dots
    vec2 g = px * 0.16;
    vec2 id = floor(g);
    vec2 f = fract(g);
    vec2 jitter = (hash22(id) - 0.5) * 0.65;
    t = clamp(length(f - 0.5 - jitter) * 1.65, 0.0, 1.0);
  } else {
    // Jitter noise breakup
    t = hash21(px * 0.5 + sin(u_time * 2.0));
  }

  float dithered = step(t, val);
  return mix(val, dithered, amount);
}

void main() {
  vec2 maskUv = vec2(v_uv.x, 1.0 - v_uv.y);
  float alpha = texture2D(u_mask, maskUv).a;
  if (alpha < 0.01) discard;

  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2((v_uv.x - 0.5) * aspect, v_uv.y - 0.5);

  // Interactive pointer ink stirring (viscous swirl + drag trail)
  vec2 stirOffset = vec2(0.0);
  float stirEnergy = 0.0;
  for (int i = 0; i < ${MAX_STIRS}; i++) {
    vec4 sp = u_stirPos[i];
    vec4 sv = u_stirVel[i];
    float life = sp.z;
    if (life <= 0.001) continue;
    vec2 d = p - vec2((sp.x - 0.5) * aspect, sp.y - 0.5);
    float dist2 = dot(d, d);
    float radius = 0.065 + (1.0 - life) * 0.045;
    float falloff = exp(-dist2 / max(radius * radius, 0.0001)) * life;
    vec2 vel = sv.xy;
    // Perpendicular curl component makes the marbling fold into crisp eddies
    vec2 curl = vec2(-d.y, d.x) * (1.8 * sv.z);
    stirOffset -= (vel * 0.48 + curl * 0.28) * falloff;
    stirEnergy += falloff;
  }

  // Click-to-drop expanding ink ripples
  float dropRing = 0.0;
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    vec4 dr = u_drops[i];
    if (dr.w <= 0.001) continue;
    vec2 d = p - vec2((dr.x - 0.5) * aspect, dr.y - 0.5);
    float dist = length(d);
    float rad = dr.z * 0.72;
    float band = exp(-pow((dist - rad) / 0.065, 2.0)) * dr.w;
    vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
    stirOffset -= dir * sin((dist - rad) * 26.0) * 0.08 * band;
    dropRing += band * 0.42;
  }

  float t = u_time * u_speed;
  vec2 qCoord = (p + stirOffset) * u_scale;

  // Two-stage domain-warped FBM produces organic liquid-marble veins
  vec2 q = vec2(
    fbm(qCoord + vec2(0.0, t * 0.22)),
    fbm(qCoord + vec2(5.2, 1.3 - t * 0.18))
  );

  vec2 r = vec2(
    fbm(qCoord + u_warp * 1.45 * q + vec2(1.7 + t * 0.16, 9.2)),
    fbm(qCoord + u_warp * 1.45 * q + vec2(8.3, 2.8 - t * 0.14))
  );

  float f = fbm(qCoord + u_warp * 1.15 * r + vec2(t * 0.08, -t * 0.06));
  // Sharp graphic folds / ribbons matching the video recording
  float ribbon = 0.5 + 0.5 * sin((f * 3.8 + q.x * 1.6 - r.y * 1.2 + dropRing) * 3.14159265);
  float val = clamp(mix(f, ribbon, 0.72) + stirEnergy * 0.08 - dropRing * 0.18, 0.0, 1.0);

  // Subtle contour breakup / stipple
  vec2 px = gl_FragCoord.xy;
  float st = patternMask(val, px, u_stipple);

  // Crisp 4-band marble ink ramp (bright white -> light silver -> dark slate -> ink black)
  vec3 col = u_c3;
  col = mix(col, u_c2, smoothstep(0.16, 0.22, st));
  col = mix(col, u_c1, smoothstep(0.42, 0.49, st));
  col = mix(col, u_c0, smoothstep(0.64, 0.71, st));

  // Fine micro-grain right along transitions for a tactile printed-ink edge
  float edge = abs(fract(st * 3.0) - 0.5);
  float micro = (hash21(px * 1.3 + t) - 0.5) * 0.045 * (1.0 - edge * 1.6);
  col = clamp(col + micro, 0.0, 1.0);

  // Optional left-to-right stipple-in reveal
  float revealAlpha = 1.0;
  if (u_reveal < 0.999) {
    float edgePos = u_reveal * 1.25 - 0.12;
    float spread = 0.14;
    float prog = clamp((edgePos - v_uv.x) / spread, 0.0, 1.0);
    float dotNoise = hash21(floor(px * 0.45));
    revealAlpha = smoothstep(0.0, 1.0, prog * 1.35 - dotNoise * 0.45);
  }

  gl_FragColor = vec4(col, alpha * revealAlpha);
}
`;

function parseColor(input: string): [number, number, number] {
  if (typeof document === "undefined") return [1, 1, 1];
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return [1, 1, 1];
  let resolved = input.trim();
  if (resolved.startsWith("var(")) {
    const varName = resolved.slice(4, -1).split(",")[0].trim();
    const cssVal = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (cssVal) resolved = cssVal;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillStyle = resolved;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function StippleType({
  text = "Made by hand",
  colors = DEFAULT_COLORS,
  background,
  fontFamily = "var(--font-roboto), Roboto, Arial, Helvetica, sans-serif",
  fontWeight = 900,
  fontSize = "clamp(48px, 11vw, 176px)",
  letterSpacing = -0.04,
  speed = 0.32,
  scale = 2.5,
  warp = 1.45,
  stippleAmount = 0.14,
  mode = "marble",
  interactive = true,
  reveal = false,
  className = "",
  as: Tag = "h2",
}: StippleTypeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  // Store latest dynamic params in a ref so prop tweaks never tear down the WebGL context.
  const paramsRef = useRef({ colors, speed, scale, warp, stippleAmount, mode, interactive, reveal });
  useEffect(() => {
    paramsRef.current = { colors, speed, scale, warp, stippleAmount, mode, interactive, reveal };
  }, [colors, speed, scale, warp, stippleAmount, mode, interactive, reveal]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    gl.useProgram(program);

    // Full-screen quad
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations
    const uMask = gl.getUniformLocation(program, "u_mask");
    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uSpeed = gl.getUniformLocation(program, "u_speed");
    const uScale = gl.getUniformLocation(program, "u_scale");
    const uWarp = gl.getUniformLocation(program, "u_warp");
    const uStipple = gl.getUniformLocation(program, "u_stipple");
    const uReveal = gl.getUniformLocation(program, "u_reveal");
    const uMode = gl.getUniformLocation(program, "u_mode");
    const uC0 = gl.getUniformLocation(program, "u_c0");
    const uC1 = gl.getUniformLocation(program, "u_c1");
    const uC2 = gl.getUniformLocation(program, "u_c2");
    const uC3 = gl.getUniformLocation(program, "u_c3");
    const uStirPos = gl.getUniformLocation(program, "u_stirPos[0]");
    const uStirVel = gl.getUniformLocation(program, "u_stirVel[0]");
    const uDrops = gl.getUniformLocation(program, "u_drops[0]");

    // Glyph mask texture
    const maskCanvas = document.createElement("canvas");
    const maskCtx = maskCanvas.getContext("2d");
    const maskTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(uMask, 0);

    // Resolve CSS custom property font family for Canvas2D
    const resolveFontFamily = () => {
      if (fontFamily.includes("var(")) {
        const match = fontFamily.match(/var\((--[^,)]+)\)/);
        if (match) {
          const val = getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim();
          if (val) return fontFamily.replace(match[0], val);
        }
      }
      return fontFamily;
    };

    let width = 1;
    let height = 1;
    const paintMask = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);

      if (!maskCtx) return;
      maskCanvas.width = width;
      maskCanvas.height = height;
      maskCtx.clearRect(0, 0, width, height);

      // Compute pixel font size from wrapper's rendered typography
      const computed = getComputedStyle(wrap);
      let pxSize = parseFloat(computed.fontSize) * dpr;
      const fam = resolveFontFamily();
      maskCtx.font = `${fontWeight} ${pxSize}px ${fam}`;

      // Shrink gracefully if text exceeds horizontal bounds
      const maxTextW = width * 0.94;
      const chars = [...text];
      const measureTotal = (size: number) => {
        maskCtx.font = `${fontWeight} ${size}px ${fam}`;
        const gap = size * letterSpacing;
        return chars.reduce((acc, ch, idx) => acc + maskCtx.measureText(ch).width + (idx < chars.length - 1 ? gap : 0), 0);
      };

      let totalW = measureTotal(pxSize);
      if (totalW > maxTextW && totalW > 0) {
        pxSize = pxSize * (maxTextW / totalW);
        totalW = measureTotal(pxSize);
      }

      // Draw crisp letterforms centered in mask canvas
      maskCtx.font = `${fontWeight} ${pxSize}px ${fam}`;
      maskCtx.fillStyle = "#ffffff";
      maskCtx.textBaseline = "middle";
      maskCtx.textAlign = "left";

      const gap = pxSize * letterSpacing;
      let cursorX = (width - totalW) * 0.5;
      const centerY = height * 0.52;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        maskCtx.fillText(ch, cursorX, centerY);
        cursorX += maskCtx.measureText(ch).width + gap;
      }

      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
    };

    // Parse initial colors
    let lastColorKey = "";
    const cachedRGB: [number, number, number][] = [
      [0.96, 0.96, 0.96],
      [0.71, 0.71, 0.71],
      [0.3, 0.3, 0.3],
      [0.07, 0.07, 0.07],
    ];
    const syncColors = () => {
      const key = paramsRef.current.colors.join("|");
      if (key === lastColorKey) return;
      lastColorKey = key;
      for (let i = 0; i < 4; i++) {
        cachedRGB[i] = parseColor(paramsRef.current.colors[i]);
      }
    };

    // Interactive stir trail & click drops
    const stirPosData = new Float32Array(MAX_STIRS * 4);
    const stirVelData = new Float32Array(MAX_STIRS * 4);
    const dropData = new Float32Array(MAX_DROPS * 4);
    let stirIdx = 0;
    let dropIdx = 0;
    let prevX = -1;
    let prevY = -1;

    const toUv = (clientX: number, clientY: number): [number, number] => {
      const r = wrap.getBoundingClientRect();
      return [(clientX - r.left) / Math.max(r.width, 1), 1 - (clientY - r.top) / Math.max(r.height, 1)];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!paramsRef.current.interactive) return;
      const [u, v] = toUv(e.clientX, e.clientY);
      if (prevX < 0) {
        prevX = u;
        prevY = v;
        return;
      }
      const dx = Math.max(-0.2, Math.min(0.2, (u - prevX) * 6.5));
      const dy = Math.max(-0.2, Math.min(0.2, (v - prevY) * 6.5));
      const mag = Math.hypot(dx, dy);
      if (mag > 0.008) {
        const base = stirIdx * 4;
        stirPosData[base] = u;
        stirPosData[base + 1] = v;
        stirPosData[base + 2] = 1.0; // life
        stirPosData[base + 3] = 1.0;
        stirVelData[base] = dx;
        stirVelData[base + 1] = dy;
        stirVelData[base + 2] = Math.min(1.5, mag * 6.0) * (dx >= 0 ? 1 : -1); // swirl spin sign
        stirVelData[base + 3] = 0;
        stirIdx = (stirIdx + 1) % MAX_STIRS;
      }
      prevX = u;
      prevY = v;
    };

    const onPointerLeave = () => {
      prevX = -1;
      prevY = -1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!paramsRef.current.interactive) return;
      const [u, v] = toUv(e.clientX, e.clientY);
      const base = dropIdx * 4;
      dropData[base] = u;
      dropData[base + 1] = v;
      dropData[base + 2] = 0.0; // age
      dropData[base + 3] = 1.0; // active strength
      dropIdx = (dropIdx + 1) % MAX_DROPS;
    };

    wrap.addEventListener("pointermove", onPointerMove, { passive: true });
    wrap.addEventListener("pointerleave", onPointerLeave, { passive: true });
    wrap.addEventListener("pointerdown", onPointerDown, { passive: true });

    let alive = true;
    const drawFrame = (elapsed: number, revealP: number) => {
      if (!alive) return;
      const p = paramsRef.current;
      syncColors();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uSpeed, p.speed);
      gl.uniform1f(uScale, p.scale);
      gl.uniform1f(uWarp, p.warp);
      gl.uniform1f(uStipple, p.stippleAmount);
      gl.uniform1f(uReveal, revealP);
      gl.uniform1i(uMode, MODE_INDEX[p.mode] ?? 0);
      gl.uniform3f(uC0, cachedRGB[0][0], cachedRGB[0][1], cachedRGB[0][2]);
      gl.uniform3f(uC1, cachedRGB[1][0], cachedRGB[1][1], cachedRGB[1][2]);
      gl.uniform3f(uC2, cachedRGB[2][0], cachedRGB[2][1], cachedRGB[2][2]);
      gl.uniform3f(uC3, cachedRGB[3][0], cachedRGB[3][1], cachedRGB[3][2]);
      gl.uniform4fv(uStirPos, stirPosData);
      gl.uniform4fv(uStirVel, stirVelData);
      gl.uniform4fv(uDrops, dropData);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let inView = true;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    io.observe(wrap);

    paintMask();
    document.fonts?.ready.then(() => {
      if (alive) {
        paintMask();
        if (reduced) drawFrame(1.4, 1);
      }
    });

    const ro = new ResizeObserver(() => {
      paintMask();
      if (reduced) drawFrame(1.4, 1);
    });
    ro.observe(wrap);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    let raf = 0;
    let last = performance.now();
    let elapsed = 1.4;
    let revealProgress = paramsRef.current.reveal ? 0 : 1;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (!inView) return;

      elapsed += dt;
      if (revealProgress < 1) {
        revealProgress = Math.min(1, revealProgress + dt * 0.72);
      }

      // Viscous decay on stir trail
      const stirDecay = Math.exp(-dt * 1.45);
      for (let i = 0; i < MAX_STIRS; i++) {
        const base = i * 4;
        if (stirPosData[base + 2] > 0.001) {
          stirPosData[base + 2] *= stirDecay;
          stirVelData[base] *= stirDecay;
          stirVelData[base + 1] *= stirDecay;
        } else {
          stirPosData[base + 2] = 0;
        }
      }

      // Expand and fade click drops
      for (let i = 0; i < MAX_DROPS; i++) {
        const base = i * 4;
        if (dropData[base + 3] > 0.001) {
          dropData[base + 2] += dt * 0.65;
          dropData[base + 3] = Math.max(0, 1 - dropData[base + 2] * 0.95);
        } else {
          dropData[base + 3] = 0;
        }
      }

      drawFrame(elapsed, revealProgress);
    };

    if (reduced) {
      drawFrame(1.4, 1);
    } else {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      wrap.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      gl.deleteTexture(maskTex);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [text, fontFamily, fontWeight, letterSpacing]);

  return (
    <div
      ref={wrapRef}
      className={`relative inline-flex w-full items-center justify-center overflow-hidden select-none ${interactive ? "cursor-crosshair" : ""} ${className}`}
      style={{
        fontSize,
        fontWeight,
        letterSpacing: `${letterSpacing}em`,
        lineHeight: 1.05,
        minHeight: "1.25em",
        background,
      }}
    >
      <Tag className={fallback ? "m-0 text-center" : "sr-only"}>{text}</Tag>
      {!fallback && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none block h-full w-full"
          style={{ position: "absolute", inset: 0 }}
        />
      )}
    </div>
  );
}
