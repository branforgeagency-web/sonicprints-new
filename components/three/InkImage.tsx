"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mountStage } from "./stage";

/* ------------------------------------------------------------------ */
/* A photo drawn in WebGL, layered over its <img> (which stays for     */
/* SEO, fallback and reduced motion). Adds what CSS can't do cleanly:  */
/* a liquid ripple under the cursor, a soft bend + colour split with   */
/* scroll speed, and depth parallax. Once the texture is on screen the */
/* parent gets data-gl-ready so CSS can hide the <img>.                */
/* ------------------------------------------------------------------ */

const VERT = /* glsl */ `
uniform float uBend;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  // scroll speed bows the photo like a sheet of paper
  p.y += sin(uv.x * 3.14159) * uBend;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uCover;     // uv scale for object-fit: cover
uniform vec2 uFocus;     // object-position (0..1)
uniform float uZoom;
uniform float uParallax;
uniform vec2 uMouse;
uniform float uHover;
uniform float uTime;
uniform float uAspect;
uniform float uSplit;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;

  // liquid ripple around the cursor
  vec2 d = (vUv - uMouse) * vec2(uAspect, 1.0);
  float dist = length(d);
  float wave = sin(dist * 34.0 - uTime * 4.2) * exp(-dist * 7.0) * uHover;
  uv += (dist > 0.0001 ? d / dist : vec2(0.0)) * wave * 0.009;

  // cover-fit, zoom and parallax
  uv = (uv - 0.5) / uZoom + 0.5;
  uv.y += uParallax * 0.045;
  uv = uv * uCover + (1.0 - uCover) * uFocus;

  vec2 sp = vec2(0.0, uSplit * 0.012);
  vec3 col = vec3(
    texture2D(tMap, uv + sp).r,
    texture2D(tMap, uv).g,
    texture2D(tMap, uv - sp).b
  );
  // a touch of light where the cursor is
  col += 0.05 * uHover * exp(-dist * 5.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

interface Props {
  src: string;
  /** CSS object-position as fractions (0..1). */
  focusX?: number;
  focusY?: number;
  /** Base zoom (headroom for ripple and parallax). */
  zoom?: number;
  className?: string;
}

export default function InkImage({ src, focusX = 0.5, focusY = 0.5, zoom = 1.08, className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const frame = host?.parentElement;
    if (!host || !frame) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the plain <img> is enough

    let hovering = false;
    const enter = () => (hovering = true);
    const leave = () => (hovering = false);
    frame.addEventListener("pointerenter", enter);
    frame.addEventListener("pointerleave", leave);

    const stop = mountStage(
      host,
      ({ scene, camera, pointer }) => {
        const uniforms = {
          tMap: { value: null as THREE.Texture | null },
          uCover: { value: new THREE.Vector2(1, 1) },
          uFocus: { value: new THREE.Vector2(focusX, 1 - focusY) },
          uZoom: { value: zoom },
          uParallax: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uHover: { value: 0 },
          uTime: { value: 0 },
          uAspect: { value: 1 },
          uSplit: { value: 0 },
          uBend: { value: 0 },
        };
        const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 24), mat);
        mesh.visible = false;
        scene.add(mesh);

        let imgAspect = 1;
        let planeAspect = 1;
        const fit = () => {
          const r = planeAspect / imgAspect;
          uniforms.uCover.value.set(Math.min(r, 1), Math.min(1 / r, 1));
          uniforms.uAspect.value = planeAspect;
        };

        let disposed = false;
        new THREE.TextureLoader().setCrossOrigin("anonymous").load(
          src,
          (tex) => {
            if (disposed) return tex.dispose();
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            const img = tex.image as HTMLImageElement;
            imgAspect = img.width / img.height;
            fit();
            uniforms.tMap.value = tex;
            mesh.visible = true;
            // let the first textured frame land before hiding the <img>
            requestAnimationFrame(() => requestAnimationFrame(() => frame.setAttribute("data-gl-ready", "")));
          },
          undefined,
          () => {}, // CORS / network failure: the <img> simply stays
        );

        let lastTop = host.getBoundingClientRect().top;
        let vel = 0;

        return {
          resize(w, h) {
            planeAspect = w / h;
            const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
            mesh.scale.set(viewH * planeAspect * 1.04, viewH * 1.04, 1);
            fit();
          },
          update(t, dt) {
            uniforms.uTime.value = t;
            const r = host.getBoundingClientRect();
            // scroll speed (px/s), smoothed
            const raw = dt > 0 ? (r.top - lastTop) / dt : 0;
            lastTop = r.top;
            vel += (raw - vel) * Math.min(1, dt * 6);
            const v = THREE.MathUtils.clamp(vel / 2600, -1, 1);
            uniforms.uSplit.value = v;
            uniforms.uBend.value = v * 0.06;
            uniforms.uParallax.value = THREE.MathUtils.clamp((r.top + r.height / 2) / window.innerHeight - 0.5, -1, 1);
            uniforms.uMouse.value.set(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5);
            uniforms.uHover.value += ((hovering ? 1 : 0) - uniforms.uHover.value) * Math.min(1, dt * 4);
            uniforms.uZoom.value = zoom + uniforms.uHover.value * 0.035;
          },
          dispose() {
            disposed = true;
            uniforms.tMap.value?.dispose();
            mat.dispose();
            mesh.geometry.dispose();
          },
        };
      },
      { fov: 30, cameraZ: 4, pointerEase: 8 },
    );

    return () => {
      stop();
      frame.removeEventListener("pointerenter", enter);
      frame.removeEventListener("pointerleave", leave);
      frame.removeAttribute("data-gl-ready");
    };
  }, [src, focusX, focusY, zoom]);

  return <div ref={hostRef} aria-hidden="true" className={`absolute inset-0 z-[1] ${className}`} />;
}
