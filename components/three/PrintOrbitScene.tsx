"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { THEME_COLORS, THEME_HEX, withAlpha } from "@/theme";
import { faceGeometry } from "./card";
import { PAINT } from "./painters";
import { createMorphPoints, sampleSphere } from "./morphPoints";
import { BRAND, disposeTree, mountStage } from "./stage";
import { labelTexture, type Painter } from "./textures";
import { createHeroFx, HERO_INTRO } from "./heroFx";

/* ------------------------------------------------------------------ */
/* Tuning                                                              */
/* ------------------------------------------------------------------ */

const RX = 4.6; // orbit radius across
const RZ = 2.9; // orbit radius in depth
const SPEED = 0.17; // radians per second
const PRINT_ZONE = 0.8; // radians either side of the front where the print line applies
const RESET_AT = 2.5; // radians past the front where products go blank again (behind the core)
const SPARKS = 260;

/* ------------------------------------------------------------------ */
/* "Printable" material: blank until the print line passes over it     */
/* ------------------------------------------------------------------ */

/** Uniforms shared by every printable material: where the print line is, and its glow. */
export const shared = {
  uBeamX: { value: 0 },
  uGlow: { value: new THREE.Color(THEME_HEX.secondaryGlow).multiplyScalar(2.2) },
};

export interface PrintState {
  /** 0 = blank, 1 = printing (left of the line is printed), 2 = printed. */
  uState: { value: number };
  uBlank: { value: THREE.Color };
}

function printable(
  map: THREE.Texture,
  blank: THREE.ColorRepresentation,
  params: THREE.MeshStandardMaterialParameters = {},
) {
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.5,
    ...params,
  });
  const own: PrintState = {
    uState: { value: 0 },
    uBlank: { value: new THREE.Color(blank) },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, shared);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPrintWorld;",
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvPrintWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPrintWorld;\nuniform float uState;\nuniform float uBeamX;\nuniform vec3 uBlank;\nuniform vec3 uGlow;",
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        // Products travel right-to-left through the line, so whatever is left of it has been printed.
        float printed = uState > 1.5 ? 1.0 : (uState > 0.5 ? step(vPrintWorld.x, uBeamX) : 0.0);
        #ifdef USE_MAP
          vec4 texel = texture2D(map, vMapUv);
          diffuseColor.rgb *= mix(uBlank, texel.rgb, printed);
        #endif`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        if (uState > 0.5 && uState < 1.5) {
          float edge = 1.0 - smoothstep(0.0, 0.07, abs(vPrintWorld.x - uBeamX));
          totalEmissiveRadiance += uGlow * edge;
        }`,
      );
  };
  mat.userData.print = own;
  return mat;
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export interface Product {
  obj: THREE.Object3D;
  prints: THREE.MeshStandardMaterial[];
}

function tshirtShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 1.05);
  s.quadraticCurveTo(0, 0.76, 0.34, 1.05);
  s.lineTo(0.64, 0.97);
  s.lineTo(1.0, 0.6);
  s.lineTo(0.78, 0.34);
  s.lineTo(0.6, 0.47);
  s.lineTo(0.6, -1.05);
  s.lineTo(-0.6, -1.05);
  s.lineTo(-0.6, 0.47);
  s.lineTo(-0.78, 0.34);
  s.lineTo(-1.0, 0.6);
  s.lineTo(-0.64, 0.97);
  s.closePath();
  return s;
}

export function buildProducts(
  tex: (w: number, h: number, p: Painter) => THREE.Texture,
): Product[] {
  const plain = (
    color: THREE.ColorRepresentation,
    params: THREE.MeshStandardMaterialParameters = {},
  ) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...params });
  const products: Product[] = [];

  /* business cards */
  {
    const g = new THREE.Group();
    const front = printable(tex(700, 400, PAINT.cardFront), THEME_HEX.paperAlt, {
      roughness: 0.35,
    });
    const edge = plain(THEME_HEX.paperAlt);
    const back = plain(THEME_HEX.paperAlt);
    const geo = new THREE.BoxGeometry(1.75, 1, 0.03);
    for (let i = 0; i < 3; i++) {
      const card = new THREE.Mesh(geo, [edge, edge, edge, edge, front, back]);
      card.position.set(i * 0.07, -i * 0.06, -i * 0.05);
      card.rotation.z = i * 0.08;
      g.add(card);
    }
    products.push({ obj: g, prints: [front] });
  }

  /* mug */
  {
    const g = new THREE.Group();
    const body = printable(tex(1024, 512, PAINT.mug), THEME_HEX.paperAlt, {
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    const cream = plain(THEME_HEX.paperAlt, { roughness: 0.22 });
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.55, 1.3, 48, 1, true),
      body,
    );
    // A cylinder's texture is centred on its back (-z); turn the logo to face out.
    cyl.rotation.y = Math.PI;
    const base = new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), cream);
    base.rotation.x = Math.PI / 2;
    base.position.y = -0.65;
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.07, 14, 32, Math.PI * 1.25),
      cream,
    );
    handle.position.x = 0.64;
    handle.rotation.z = -Math.PI * 0.62;
    g.add(cyl, base, handle);
    products.push({ obj: g, prints: [body] });
  }

  /* T-shirt */
  {
    const g = new THREE.Group();
    const shape = tshirtShape();
    const front = printable(tex(600, 630, PAINT.tshirt), THEME_HEX.creamSoft, {
      roughness: 0.9,
    });
    const fabric = plain(THEME_HEX.creamShirt, { roughness: 0.95 });
    const face = new THREE.Mesh(faceGeometry(shape, 2, 2.1), front);
    face.position.z = 0.051;
    const back = new THREE.Mesh(faceGeometry(shape, 2, 2.1), fabric);
    back.rotation.y = Math.PI;
    back.position.z = -0.051;
    const edgeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: false,
    });
    edgeGeo.translate(0, 0, -0.05);
    const edge = new THREE.Mesh(edgeGeo, [
      new THREE.MeshBasicMaterial({ visible: false }),
      fabric,
    ]);
    g.add(edge, face, back);
    g.scale.setScalar(0.85);
    products.push({ obj: g, prints: [front] });
  }

  /* packaging box */
  {
    const mat = printable(tex(512, 512, PAINT.box), THEME_HEX.kraftLight, {
      roughness: 0.75,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), mat);
    products.push({ obj: box, prints: [mat] });
  }

  /* roll-up banner */
  {
    const g = new THREE.Group();
    const mat = printable(tex(400, 1100, PAINT.banner), THEME_HEX.paperAlt);
    const sheetGeo = new THREE.PlaneGeometry(1.05, 2.9);
    const sheet = new THREE.Mesh(sheetGeo, mat);
    // Plain back so the print never shows mirrored from behind.
    const backing = new THREE.Mesh(sheetGeo, plain(THEME_HEX.creamBannerBack));
    backing.rotation.y = Math.PI;
    backing.position.z = -0.005;
    g.add(backing);
    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.13, 0.28),
      plain(THEME_HEX.bannerFoot, { metalness: 0.6, roughness: 0.35 }),
    );
    foot.position.y = -1.5;
    g.add(sheet, foot);
    products.push({ obj: g, prints: [mat] });
  }

  /* tote bag */
  {
    const g = new THREE.Group();
    const toteTex = tex(512, 580, PAINT.tote);
    const front = printable(toteTex, THEME_HEX.creamTote, { roughness: 0.95 });
    const canvas = plain(THEME_HEX.creamCanvas, { roughness: 0.95 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.16), [
      canvas,
      canvas,
      canvas,
      canvas,
      front,
      canvas,
    ]);
    for (const x of [-0.34, 0.34]) {
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.035, 10, 32, Math.PI),
        canvas,
      );
      strap.position.set(x, 0.82, 0);
      g.add(strap);
    }
    g.add(bag);
    products.push({ obj: g, prints: [front] });
  }

  /* notebook */
  {
    const cover = printable(tex(450, 620, PAINT.notebook), THEME_HEX.creamNotebook, {
      roughness: 0.6,
    });
    const pages = plain(THEME_HEX.creamOffWhite, { roughness: 0.9 });
    const book = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.75, 0.2), [
      pages,
      pages,
      pages,
      pages,
      cover,
      pages,
    ]);
    products.push({ obj: book, prints: [cover] });
  }

  /* sticker */
  {
    const top = printable(tex(256, 256, PAINT.sticker), THEME_HEX.white, {
      roughness: 0.3,
    });
    const sticker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.03, 48),
      [plain(THEME_HEX.white), top, plain(THEME_HEX.white)],
    );
    sticker.rotation.x = Math.PI / 2; // face the outside of the orbit
    const g = new THREE.Group();
    g.add(sticker);
    products.push({ obj: g, prints: [top] });
  }

  return products;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const easeOutBack = (t: number) =>
  1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** Angle difference wrapped to (-π, π]. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, withAlpha(THEME_COLORS.white, 0.9));
  g.addColorStop(0.35, withAlpha(THEME_COLORS.white, 0.25));
  g.addColorStop(1, withAlpha(THEME_COLORS.white, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 8;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, withAlpha(THEME_COLORS.secondaryGlow, 0));
  g.addColorStop(0.5, withAlpha(THEME_COLORS.secondaryGlow, 1));
  g.addColorStop(1, withAlpha(THEME_COLORS.secondaryGlow, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


/* ------------------------------------------------------------------ */
/* Scroll journey                                                      */
/* ------------------------------------------------------------------ */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/** How far the pinned hero has been scrolled through: 0 at the top, 1 when it lets go. */
function heroProgress(host: HTMLElement) {
  const section = host.closest("section") ?? host;
  const r = section.getBoundingClientRect();
  const run = r.height - window.innerHeight;
  if (run < 8) return clamp01(window.scrollY / Math.max(1, window.innerHeight));
  return clamp01(-r.top / run);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function PrintOrbitScene({
  className = "",
}: {
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    return mountStage(
      host,
      ({ scene, camera, pointer, renderer, reduced }) => {
        scene.fog = new THREE.Fog(BRAND.ink, 13, 24);

        scene.add(new THREE.HemisphereLight(THEME_HEX.creamTint, THEME_HEX.primary, 1.3));
        const key = new THREE.DirectionalLight(THEME_HEX.white, 1.6);
        key.position.set(-5, 7, 9);
        scene.add(key);

        const world = new THREE.Group();
        scene.add(world);

        /* products */
        const repaints: (() => void)[] = [];
        const tex = (w: number, h: number, p: Painter) => {
          const t = labelTexture(w, h, p);
          repaints.push(t.repaint);
          return t.texture;
        };
        const products = buildProducts(tex).map((p, i, all) => {
          const holder = new THREE.Group();
          holder.add(p.obj);
          world.add(holder);
          return {
            ...p,
            holder,
            base: (i / all.length) * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            /* cursor push: spring offset + velocity */
            off: new THREE.Vector3(),
            vel: new THREE.Vector3(),
            spin: 0,
          };
        });
        document.fonts.ready
          .then(() => repaints.forEach((r) => r()))
          .catch(() => {});

        /* particle core: a calm sphere of sparkles (no morphing) */
        const coreCount = window.innerWidth < 640 ? 5200 : 9500;
        const cloud = createMorphPoints({
          count: coreCount,
          shapes: [sampleSphere(coreCount, 1.75)],
          pixelRatio: renderer.getPixelRatio(),
          size: 4.6,
          hold: Infinity,
          morph: 1,
          spread: 1.8,
          push: 0,
          reduced,
        });
        const coreGroup = new THREE.Group();
        coreGroup.add(cloud.points);
        world.add(coreGroup);

        // Soft glow behind the core that flares while a product is being printed.
        const haloMat = new THREE.SpriteMaterial({
          map: haloTexture(),
          color: THEME_HEX.secondaryGlow,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Sprite(haloMat);
        halo.scale.setScalar(7);
        world.add(halo);

        /* orbit track */
        const trackMat = new THREE.MeshBasicMaterial({
          color: BRAND.accent,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        });
        const track = new THREE.Mesh(new THREE.RingGeometry(0.995, 1.005, 160), trackMat);
        track.rotation.x = -Math.PI / 2;
        track.scale.set(RX, RZ, 1);
        track.position.y = -1.55;
        world.add(track);

        /* print line at the front */
        const beam = new THREE.Group();
        beam.position.set(0, 0, RZ + 0.85);
        const core = new THREE.Mesh(
          new THREE.PlaneGeometry(0.035, 3.6),
          new THREE.MeshBasicMaterial({
            color: THEME_HEX.secondaryPeach,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        const glowMat = new THREE.MeshBasicMaterial({
          map: glowTexture(),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.55,
        });
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.9), glowMat);
        const headMat = new THREE.MeshStandardMaterial({
          color: THEME_HEX.beamEmitter,
          metalness: 0.8,
          roughness: 0.3,
          emissive: BRAND.accent,
          emissiveIntensity: 0.25,
        });
        // Emitter at the foot only, so the beam fires upward and leaves the core in view.
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.32), headMat);
        head.position.y = -1.95;
        beam.add(head);
        beam.add(glow, core);
        world.add(beam);
        const beamLight = new THREE.PointLight(THEME_HEX.secondaryGlow, 18, 7, 1.6);
        beamLight.position.set(0, 0, RZ + 1.4);
        world.add(beamLight);

        /* sparks */
        const sparkPos = new Float32Array(SPARKS * 3);
        const sparkVel = new Float32Array(SPARKS * 3);
        const sparkLife = new Float32Array(SPARKS);
        const sparkGeo = new THREE.BufferGeometry();
        sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
        const sparks = new THREE.Points(
          sparkGeo,
          new THREE.PointsMaterial({
            color: THEME_HEX.secondarySpark,
            size: 0.07,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        world.add(sparks);
        sparkPos.fill(9999);
        let nextSpark = 0;
        let spawnDebt = 0;

        /* ink dust — streaks toward the camera as you dive in */
        const DUST = 520;
        const dustPos = new Float32Array(DUST * 3);
        for (let i = 0; i < DUST; i++) {
          dustPos[i * 3] = (Math.random() - 0.5) * 30;
          dustPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
          dustPos[i * 3 + 2] = (Math.random() - 0.5) * 26 - 3;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
        const dustMat = new THREE.PointsMaterial({
          color: BRAND.accent,
          size: 0.05,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
        const dust = new THREE.Points(dustGeo, dustMat);
        scene.add(dust);

        /* post-processing */
        const narrowScreen = window.innerWidth < 640;
        const fx = createHeroFx(renderer, scene, camera, { bloom: !narrowScreen });

        const beamWorld = new THREE.Vector3();
        const tmp = new THREE.Vector3();
        const ndc = new THREE.Vector3();
        const mouseUv = new THREE.Vector2(0.5, 0.5);
        let orbit = 0;
        let W = 1;
        let H = 1;
        let narrow = false;
        let baseZ = 14.5;
        let prog = 0; // smoothed scroll progress
        let lastProg = 0;
        let introAt = reduced ? -10 : Infinity;

        const frame = (pr: number, fly: number) => {
          // pr: scroll journey 0..1; fly: intro fly-in 0..1
          const dive = easeInOut(clamp01(pr / 0.82));
          const z = baseZ - (baseZ - 0.4) * Math.pow(dive, 1.15) + (1 - fly) * 16;
          camera.position.set(pointer.x * 0.6 * (1 - dive), 2.3 - dive * 2.1 + (1 - fly) * 3, z);
          camera.lookAt(0, -0.2 + dive * 0.2, 0);
          // the scene starts beside the copy, then slides to centre as the copy leaves
          const side = 1 - clamp01(pr / 0.4);
          if (narrow) camera.setViewOffset(W, H, 0, H * 0.2 * side, W, H);
          else if (W / H < 1.25) camera.setViewOffset(W, H, 0, H * 0.12 * side, W, H);
          else camera.setViewOffset(W, H, -W * 0.2 * side, 0, W, H);
          return dive;
        };

        return {
          resize: (w, h) => {
            W = w;
            H = h;
            narrow = w / h < 0.8;
            cloud.uniforms.uSize.value = narrow ? 2.4 : 4.6;
            // Phones: pull in closer and let the orbit run off the sides, so the core stays big.
            baseZ = narrow ? 19 : 14.5;
            fx.setSize(w, h);
            frame(prog, reduced ? 1 : 0);
          },
          update: (t, dt) => {
            if (!Number.isFinite(introAt) && HERO_INTRO.started) introAt = t;
            const since = t - introAt; // negative / -Infinity until the loader lifts
            const fly = reduced ? 1 : easeOutCubic(clamp01(since / 2.4));

            /* scroll: smoothed so the camera glides, plus speed for the fringe */
            const target = heroProgress(host);
            prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
            const speed = dt > 0 ? Math.abs(prog - lastProg) / dt : 0;
            lastProg = prog;
            const dive = frame(prog, fly);

            orbit += dt * SPEED * (1 + dive * 3.5) + (1 - fly) * dt * 0.9;

            world.rotation.set(0.16 + dive * 0.25 - pointer.y * 0.06 * (1 - dive), pointer.x * 0.14 + (1 - fly) * 1.4, dive * 0.25);
            world.position.y = 0;

            beam.getWorldPosition(beamWorld);
            shared.uBeamX.value = beamWorld.x;

            /* products orbit, spiral outward past the camera on the dive, and dodge the cursor */
            const spread = 1 + dive * 1.9;
            const aspect = W / H;
            let activity = 0;
            products.forEach((p, i) => {
              const theta = p.base + orbit;
              const intro = reduced ? 1 : clamp01((since - 0.5 - i * 0.12) / 1);

              p.holder.getWorldPosition(tmp);
              ndc.copy(tmp).project(camera);
              const dx = (ndc.x - pointer.x) * aspect;
              const dy = ndc.y - pointer.y;
              const dist = Math.hypot(dx, dy);
              const reach = 0.42;
              if (!reduced && dist < reach && ndc.z < 1) {
                const f = (1 - dist / reach) ** 2 * 26;
                p.vel.x += (dx / (dist + 1e-4)) * f * dt;
                p.vel.y += (dy / (dist + 1e-4)) * f * dt;
                p.spin += f * dt * 0.35 * Math.sign(dx || 1);
              }
              // spring back home
              p.vel.addScaledVector(p.off, -18 * dt);
              p.vel.multiplyScalar(Math.exp(-4.5 * dt));
              p.off.addScaledVector(p.vel, dt);
              p.spin *= Math.exp(-2.2 * dt);

              p.holder.position.set(
                Math.cos(theta) * RX * spread + p.off.x,
                Math.sin(t * 0.9 + p.phase) * 0.18 + p.off.y + dive * Math.sin(p.base * 3) * 2.2,
                Math.sin(theta) * RZ * spread,
              );
              p.holder.rotation.set(
                Math.sin(t * 0.7 + p.phase) * 0.08 + p.off.y * 0.4,
                Math.PI / 2 - theta + Math.sin(t * 0.5 + p.phase) * 0.15 + p.spin,
                Math.sin(t * 0.6 + p.phase) * 0.05 - p.off.x * 0.3,
              );
              p.holder.scale.setScalar(Math.max(0.0001, easeOutBack(intro)));

              // Where is this product relative to the front of the orbit?
              const a = wrap(theta - Math.PI / 2);
              const state = a > RESET_AT || a < -PRINT_ZONE ? 0 : a <= PRINT_ZONE ? 1 : 2;
              for (const m of p.prints) (m.userData.print as PrintState).uState.value = state;
              if (state === 1 && dive < 0.5) {
                activity = Math.max(activity, 1 - Math.min(1, Math.abs(tmp.x - beamWorld.x) / 1.1));
              }
            });

            /* the press fades out as we dive through it */
            const keep = 1 - clamp01(dive * 2.2);
            beam.visible = keep > 0.01;
            trackMat.opacity = 0.35 * keep;
            const pulse = 0.5 + 0.5 * Math.sin(t * 9);
            glowMat.opacity = (0.35 + activity * 0.45 + pulse * 0.08) * keep;
            beamLight.intensity = (8 + activity * 32) * keep;
            headMat.emissiveIntensity = 0.25 + activity * 0.9;

            /* sparks fly off in the direction of travel while printing */
            spawnDebt += dt * activity * 260;
            while (spawnDebt >= 1) {
              spawnDebt -= 1;
              const k = nextSpark;
              nextSpark = (nextSpark + 1) % SPARKS;
              sparkPos[k * 3] = beam.position.x;
              sparkPos[k * 3 + 1] = (Math.random() - 0.5) * 3;
              sparkPos[k * 3 + 2] = beam.position.z - 0.2;
              sparkVel[k * 3] = -0.6 - Math.random() * 2.4;
              sparkVel[k * 3 + 1] = (Math.random() - 0.3) * 1.6;
              sparkVel[k * 3 + 2] = 0.4 + Math.random() * 1.4;
              sparkLife[k] = 0.35 + Math.random() * 0.5;
            }
            for (let k = 0; k < SPARKS; k++) {
              if (sparkLife[k] <= 0) continue;
              sparkLife[k] -= dt;
              if (sparkLife[k] <= 0) {
                sparkPos[k * 3] = 9999;
                continue;
              }
              sparkVel[k * 3 + 1] -= 4 * dt;
              sparkPos[k * 3] += sparkVel[k * 3] * dt;
              sparkPos[k * 3 + 1] += sparkVel[k * 3 + 1] * dt;
              sparkPos[k * 3 + 2] += sparkVel[k * 3 + 2] * dt;
            }
            sparkGeo.attributes.position.needsUpdate = true;

            /* the core: same calm sphere — the camera flies into it */
            cloud.update(t, dt);
            cloud.uniforms.uEnergy.value += (Math.max(activity, dive * 0.25) - cloud.uniforms.uEnergy.value) * Math.min(1, dt * 4);
            coreGroup.rotation.y = t * 0.25 + dive * 1.5;
            coreGroup.rotation.z = Math.sin(t * 0.3) * 0.12;
            const d = reduced ? 1 : easeOutBack(clamp01((since - 0.2) / 1.3));
            coreGroup.scale.setScalar(Math.max(0.0001, d));
            haloMat.opacity = (0.22 + activity * 0.35 + Math.sin(t * 2) * 0.04) * d * (1 - dive * 0.6);
            halo.scale.setScalar(6.5 + activity * 1.5 + dive * 2);
            track.rotation.z = -t * 0.05;
            dust.rotation.y = t * 0.015;
            dust.position.y = Math.sin(t * 0.25) * 0.3;
            dust.position.z = dive * 14;
            dustMat.size = 0.05 + dive * 0.07;
            dustMat.opacity = 0.5 + dive * 0.3;

            /* post: cursor ink, speed fringe, ink-dissolve into the About section */
            mouseUv.set(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5);
            const aberr = 0.0015 + Math.min(0.005, speed * 0.008) + dive * 0.002;
            const dissolve = reduced ? (prog > 0.85 ? 1 : 0) : clamp01((prog - 0.7) / 0.27);
            fx.update(t, reduced ? 0 : dt, mouseUv, aberr, dissolve);
          },
          render: () => fx.render(),
          dispose: () => {
            fx.dispose();
            cloud.dispose();
            disposeTree(world);
            disposeTree(dust);
          },
        };
      },
      { fov: 36, clearColor: BRAND.ink },
    );
  }, []);

  return <div ref={hostRef} aria-hidden="true" className={`absolute inset-0 ${className}`} />;
}
