"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { THEME_HEX } from "@/theme";
import { BRAND, disposeTree, mountStage } from "./stage";

/* ------------------------------------------------------------------ */
/* Tuning                                                              */
/* ------------------------------------------------------------------ */

/** How quickly the drawn progress catches up with the scroll position (per second). */
const FOLLOW_RATE = 5;
/** Camera offset from the job marker. */
const CAM_OFFSET = new THREE.Vector3(2.2, 2.4, 7.5);

/** A winding path; one control point per stage so each stage sits on the curve. */
function stagePoints(count: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    pts.push(new THREE.Vector3(side * 2.6, Math.sin(i * 1.3) * 1.1, -i * 6));
  }
  return pts;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface Props {
  /** 0..1 scroll progress through the pipeline, written by the parent. */
  progressRef: RefObject<number>;
  stages: number;
  className?: string;
}

export default function PipelineScene({ progressRef, stages, className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    return mountStage(
      host,
      ({ scene, camera, pointer }) => {
        scene.fog = new THREE.FogExp2(THEME_HEX.white, 0.022);

        scene.add(new THREE.AmbientLight(THEME_HEX.white, 0.85));
        const key = new THREE.DirectionalLight(THEME_HEX.white, 1.5);
        key.position.set(4, 9, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(THEME_HEX.secondarySoft, 0.7);
        rim.position.set(-6, -3, -4);
        scene.add(rim);

        const root = new THREE.Group();
        scene.add(root);

        const points = stagePoints(stages);
        const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4);
        // Arc-length positions of each stage along the curve (stages aren't evenly spaced by length).
        const stageU = points.map((p) => {
          let best = 0;
          let bestD = Infinity;
          for (let i = 0; i <= 200; i++) {
            const d = curve.getPointAt(i / 200).distanceToSquared(p);
            if (d < bestD) {
              bestD = d;
              best = i / 200;
            }
          }
          return best;
        });

        /* track: crisp unlit guide + offset parallel rail + bright amber progress path */
        const SEG = 600;
        const trackGeo = new THREE.TubeGeometry(curve, SEG, 0.055, 8, false);
        root.add(new THREE.Mesh(trackGeo, new THREE.MeshBasicMaterial({ color: BRAND.ink, transparent: true, opacity: 0.18 })));
        const ghostPoints = points.map((p, idx) => new THREE.Vector3(p.x * 1.18, p.y - 0.55 + (idx % 2 === 0 ? 0.35 : -0.35), p.z));
        const ghostCurve = new THREE.CatmullRomCurve3(ghostPoints, false, "catmullrom", 0.45);
        root.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(ghostCurve, 320, 0.022, 6, false),
            new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0.22 }),
          ),
        );
        const litGeo = new THREE.TubeGeometry(curve, SEG, 0.09, 10, false);
        const lit = new THREE.Mesh(litGeo, new THREE.MeshBasicMaterial({ color: BRAND.accent }));
        root.add(lit);
        const litIndexCount = litGeo.index ? litGeo.index.count : 0;

        /* stage nodes */
        const nodeGeo = new THREE.IcosahedronGeometry(0.6, 1);
        const wireGeo = new THREE.IcosahedronGeometry(0.92, 1);
        const ringGeo = new THREE.TorusGeometry(1.22, 0.024, 8, 64);
        const orbitGeo = new THREE.TorusGeometry(1.55, 0.014, 8, 64);
        const pulseGeo = new THREE.TorusGeometry(1.3, 0.016, 8, 64);
        const nodes = points.map((p, k) => {
          const g = new THREE.Group();
          g.position.copy(p);
          const core = new THREE.Mesh(
            nodeGeo,
            new THREE.MeshStandardMaterial({ color: THEME_HEX.paperCardAlt, emissive: BRAND.accent, emissiveIntensity: 0, roughness: 0.38, metalness: 0.16, flatShading: true }),
          );
          const wire = new THREE.Mesh(wireGeo, new THREE.MeshBasicMaterial({ color: BRAND.ink, wireframe: true, transparent: true, opacity: 0.32 }));
          const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0 }));
          const orbit = new THREE.Mesh(orbitGeo, new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? BRAND.ink : BRAND.accent, transparent: true, opacity: 0.26 }));
          orbit.rotation.set(0.9 + k * 0.3, 0.4, 0.2);
          const pulse = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0, depthWrite: false }));
          g.add(core, wire, ring, orbit, pulse);
          root.add(g);
          return { g, core, wire, ring, orbit, pulse, lit: 0 };
        });

        /* the job travelling the line */
        const job = new THREE.Group();
        const jobCore = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 16), new THREE.MeshBasicMaterial({ color: BRAND.accent }));
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 32, 16),
          new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0.24, depthWrite: false }),
        );
        const jobLight = new THREE.PointLight(BRAND.accent, 22, 12, 1.7);
        job.add(jobCore, halo, jobLight);
        root.add(job);

        /* trail particles behind the job */
        const TRAIL = 90;
        const trailPos = new Float32Array(TRAIL * 3);
        const trailGeo = new THREE.BufferGeometry();
        trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
        const trail = new THREE.Points(
          trailGeo,
          new THREE.PointsMaterial({ color: BRAND.accent, size: 0.11, transparent: true, opacity: 0.72, depthWrite: false }),
        );
        root.add(trail);

        /* ambient ink dust + warm amber specks across the full corridor */
        const STARS = 900;
        const starPos = new Float32Array(STARS * 3);
        for (let i = 0; i < STARS; i++) {
          starPos[i * 3] = (Math.random() - 0.5) * 46;
          starPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
          starPos[i * 3 + 2] = 10 - Math.random() * (stages * 6 + 32);
        }
        const starGeo = new THREE.BufferGeometry();
        starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
        const stars = new THREE.Points(
          starGeo,
          new THREE.PointsMaterial({ color: BRAND.ink, size: 0.085, transparent: true, opacity: 0.3, depthWrite: false }),
        );
        scene.add(stars);

        const SPARKS = 220;
        const sparkPos = new Float32Array(SPARKS * 3);
        for (let i = 0; i < SPARKS; i++) {
          sparkPos[i * 3] = (Math.random() - 0.5) * 40;
          sparkPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
          sparkPos[i * 3 + 2] = 10 - Math.random() * (stages * 6 + 28);
        }
        const sparkGeo = new THREE.BufferGeometry();
        sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
        const sparks = new THREE.Points(
          sparkGeo,
          new THREE.PointsMaterial({ color: BRAND.accent, size: 0.14, transparent: true, opacity: 0.45, depthWrite: false }),
        );
        scene.add(sparks);

        /* floor drafting grid + subtle upper frame grid */
        const grid = new THREE.GridHelper(120, 90, BRAND.accent, THEME_HEX.primaryMuted);
        grid.position.set(0, -3.0, -stages * 3);
        const gridMat = grid.material as THREE.Material;
        gridMat.transparent = true;
        gridMat.opacity = 0.28;
        scene.add(grid);

        const ceilingGrid = new THREE.GridHelper(120, 48, THEME_HEX.secondarySoft, THEME_HEX.creamBorder);
        ceilingGrid.position.set(0, 5.8, -stages * 3);
        const ceilMat = ceilingGrid.material as THREE.Material;
        ceilMat.transparent = true;
        ceilMat.opacity = 0.14;
        scene.add(ceilingGrid);

        let shown = 0;
        const camPos = new THREE.Vector3();
        const lookAt = new THREE.Vector3();
        const camTarget = new THREE.Vector3();
        const lookTarget = new THREE.Vector3();
        const tmp = new THREE.Vector3();
        let first = true;

        return {
          resize: (w, h) => {
            // Frame the job off-centre so it clears the text: right of the panels on desktop, above them on mobile.
            if (w >= 768) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
            else camera.setViewOffset(w, h, 0, h * 0.16, w, h);
          },
          update: (t, dt) => {
            const target = THREE.MathUtils.clamp(progressRef.current ?? 0, 0, 1);
            shown = first ? target : shown + (target - shown) * (1 - Math.exp(-dt * FOLLOW_RATE));

            // Map 0..1 progress so it rests on each stage node rather than between them.
            const seg = shown * (stages - 1);
            const i = Math.min(stages - 2, Math.floor(seg));
            const f = seg - i;
            const eased = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
            const u = THREE.MathUtils.lerp(stageU[i], stageU[i + 1], eased);

            curve.getPointAt(u, job.position);
            halo.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
            lit.geometry.setDrawRange(0, Math.floor((litIndexCount * u) / 6) * 6);

            for (let k = 0; k < TRAIL; k++) {
              const tu = Math.max(0, u - k * 0.0018);
              curve.getPointAt(tu, tmp);
              const jitter = k * 0.004;
              trailPos[k * 3] = tmp.x + Math.sin(t * 3 + k) * jitter;
              trailPos[k * 3 + 1] = tmp.y + Math.cos(t * 2.5 + k) * jitter;
              trailPos[k * 3 + 2] = tmp.z;
            }
            trailGeo.attributes.position.needsUpdate = true;

            // Gentle drift on ambient particles so the white backdrop stays alive even when paused.
            stars.position.y = Math.sin(t * 0.22) * 0.35;
            stars.position.x = Math.cos(t * 0.16) * 0.25;
            sparks.position.y = Math.sin(t * 0.35 + 1.1) * 0.5;
            sparks.position.x = Math.sin(t * 0.2 + 0.4) * 0.4;

            nodes.forEach((n, k) => {
              const reached = u >= stageU[k] - 0.002 ? 1 : 0;
              n.lit += (reached - n.lit) * (1 - Math.exp(-dt * 6));
              const mat = n.core.material as THREE.MeshStandardMaterial;
              mat.emissiveIntensity = n.lit * 0.9;
              n.core.rotation.y = t * 0.4 + k;
              n.core.rotation.x = t * 0.25;
              n.wire.rotation.y = -t * 0.22;
              n.orbit.rotation.z = t * (k % 2 === 0 ? 0.32 : -0.28);
              n.orbit.rotation.x = 0.85 + Math.sin(t * 0.4 + k) * 0.18;
              const near = Math.max(0, 1 - Math.abs(u - stageU[k]) * 14);
              (n.ring.material as THREE.MeshBasicMaterial).opacity = near * 0.92;
              n.ring.scale.setScalar(1 + near * 0.25 + Math.sin(t * 3) * 0.04 * near);
              n.ring.lookAt(camera.position);

              const wave = (t * 0.55 + k * 0.17) % 1;
              (n.pulse.material as THREE.MeshBasicMaterial).opacity = near * (1 - wave) * 0.55;
              n.pulse.scale.setScalar(1 + wave * 1.15);
              n.pulse.lookAt(camera.position);
            });

            // Camera trails the job, swaying with the pointer; looks slightly ahead along the line.
            camTarget.copy(job.position).add(CAM_OFFSET);
            camTarget.x += pointer.x * 1.2;
            camTarget.y += pointer.y * 0.8;
            curve.getPointAt(Math.min(1, u + 0.04), lookTarget);
            lookTarget.lerp(job.position, 0.6);
            const k = first ? 1 : 1 - Math.exp(-dt * 3);
            camPos.lerp(camTarget, k);
            lookAt.lerp(lookTarget, k);
            camera.position.copy(camPos);
            camera.lookAt(lookAt);
            first = false;
          },
          dispose: () => {
            disposeTree(root);
            disposeTree(stars);
            disposeTree(sparks);
            grid.dispose();
            ceilingGrid.dispose();
          },
        };
      },
      { fov: 45, cameraZ: 8 },
    );
  }, [progressRef, stages]);

  return <div ref={hostRef} aria-hidden="true" className={`absolute inset-0 ${className}`} />;
}
