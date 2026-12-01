'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Grid3X3, RotateCcw } from 'lucide-react';
import type { StudioFinishPreset } from './Canvas360Viewer';

type CameraPresetId = 'hero' | 'front' | 'detail' | 'top';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: '3/4 Hero', pos: [2.75, 1.72, 2.95], target: [0, 0.48, 0] },
  front: { label: 'Front', pos: [0, 1.05, 3.55], target: [0, 0.48, 0] },
  detail: { label: 'Joinery', pos: [1.55, 0.85, 1.48], target: [0.28, 0.44, 0.2] },
  top: { label: 'Top Plan', pos: [0, 3.9, 0.55], target: [0, 0.42, 0] },
};

/**
 * Generate tileable procedural CanvasTexture for wood grain albedo & micro-bump.
 */
function createWoodTextures(baseHex: string, maxAnisotropy: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = baseHex;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.14) * 0.5 + 0.5;
      cCtx.fillStyle = wave > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(24,14,6,0.14)';
      cCtx.fillRect(0, y, size, 1.5);
      const bVal = Math.round(110 + wave * 42);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generate procedural woven bouclé / linen fabric albedo + micro-relief bump textures.
 */
function createFabricTextures(baseHex: string, maxAnisotropy: number) {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = baseHex;
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const checker = ((x + y) / 4) % 2 === 0;
        cCtx.fillStyle = checker ? 'rgba(255,255,255,0.08)' : 'rgba(23,20,16,0.09)';
        cCtx.fillRect(x, y, 3, 2);
        bCtx.fillStyle = checker ? '#B2B2B2' : '#525252';
        bCtx.fillRect(x, y, 3, 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generate soft radial floor contact-shadow texture.
 */
function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(20, 19, 17, 0.52)');
    grad.addColorStop(0.55, 'rgba(20, 19, 17, 0.22)');
    grad.addColorStop(1, 'rgba(20, 19, 17, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build a beveled rounded rectangle geometry for plush Scandinavian cushions.
 */
function createRoundedCushionGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.08
): THREE.ExtrudeGeometry {
  const hw = width / 2 - radius;
  const hh = height / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - radius);
  shape.lineTo(hw, -hh - radius);
  shape.quadraticCurveTo(hw + radius, -hh - radius, hw + radius, -hh);
  shape.lineTo(hw + radius, hh);
  shape.quadraticCurveTo(hw + radius, hh + radius, hw, hh + radius);
  shape.lineTo(-hw, hh + radius);
  shape.quadraticCurveTo(-hw - radius, hh + radius, -hw - radius, hh);
  shape.lineTo(-hw - radius, -hh);
  shape.quadraticCurveTo(-hw - radius, -hh - radius, -hw, -hh - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, depth - 0.06),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.032,
  });
  geo.center();
  return geo;
}

interface ThreeProductViewerProps {
  finish: StudioFinishPreset;
  productTitle: string;
  productSku: string;
}

export default function ThreeProductViewer({
  finish,
  productTitle,
  productSku,
}: ThreeProductViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(0);
  const [wireframe, setWireframe] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Refs linking React state to stable single-mount WebGL scene
  const finishRef = useRef(finish);
  const explodedRef = useRef(exploded);
  const wireframeRef = useRef(wireframe);
  const requestRenderRef = useRef<() => void>(() => {});
  const applyMaterialRef = useRef<(f: StudioFinishPreset, wire: boolean) => void>(() => {});
  const setCameraTargetRef = useRef<(preset: CameraPresetId) => void>(() => {});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software-WebGL detection (SwiftShader / llvmpipe / WARP) — frees probe immediately
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E3DFD6');
    scene.fog = new THREE.Fog('#E3DFD6', 7.5, 16);

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.dataset.testid = 'three-webgl-canvas';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Mandatory Procedural Studio Reflections (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Calibrated Warm/Cool 3-Point Studio Lighting Rig (no blown-out highlights)
    const hemiLight = new THREE.HemisphereLight('#EEF4FA', '#B8B0A0', 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E2', 1.55);
    keyLight.position.set(3.4, 5.2, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#CADCEF', 0.85);
    rimLight.position.set(-3.4, 2.6, -3.2);
    scene.add(rimLight);

    // Procedural PBR Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let woodTextures = createWoodTextures(finishRef.current.woodHex, maxAniso);
    let fabricTextures = createFabricTextures(finishRef.current.fabricHex, maxAniso);
    const shadowTex = createContactShadowTexture();

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTextures.map,
      bumpMap: woodTextures.bumpMap,
      bumpScale: 0.012,
      roughness: 0.44,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });

    const fabricMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: fabricTextures.map,
      bumpMap: fabricTextures.bumpMap,
      bumpScale: 0.022,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color('#D5CFC3'),
      envMapIntensity: 0.45,
    });

    const brassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finishRef.current.metalHex),
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.65,
    });

    const plinthMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#CCC5B9'),
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.4,
    });

    // Grounded Architectural Limestone Plinth (y <= 0)
    const plinthGeo = new THREE.CylinderGeometry(1.55, 1.62, 0.06, 48);
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.03;
    plinth.receiveShadow = true;
    scene.add(plinth);

    // Contact shadow disc at y = 0.012 (avoids Z-fighting)
    const shadowPlaneGeo = new THREE.CircleGeometry(1.05, 40);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.012;
    scene.add(shadowPlane);

    // Composite 12-Part Procedural Scandinavian Lounge Chair Group (bottom-center at y = 0)
    const chairGroup = new THREE.Group();
    scene.add(chairGroup);

    const frameGroup = new THREE.Group();
    const legsGroup = new THREE.Group();
    const ferrulesGroup = new THREE.Group();
    const armsGroup = new THREE.Group();
    const seatGroup = new THREE.Group();
    const backGroup = new THREE.Group();
    const pillowGroup = new THREE.Group();

    chairGroup.add(frameGroup, legsGroup, ferrulesGroup, armsGroup, seatGroup, backGroup, pillowGroup);

    const geometriesToDispose: THREE.BufferGeometry[] = [plinthGeo, shadowPlaneGeo];
    const registerMesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      parent: THREE.Object3D,
      pos: [number, number, number],
      rot?: [number, number, number]
    ) => {
      geometriesToDispose.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...pos);
      if (rot) mesh.rotation.set(...rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // 1-4: 4 Tapered splayed solid timber legs
    const legGeo = new THREE.CylinderGeometry(0.034, 0.022, 0.52, 18);
    registerMesh(legGeo, woodMat, legsGroup, [-0.42, 0.27, 0.38], [0.09, 0, -0.07]);
    registerMesh(legGeo, woodMat, legsGroup, [0.42, 0.27, 0.38], [0.09, 0, 0.07]);
    registerMesh(legGeo, woodMat, legsGroup, [-0.42, 0.27, -0.38], [-0.12, 0, -0.07]);
    registerMesh(legGeo, woodMat, legsGroup, [0.42, 0.27, -0.38], [-0.12, 0, 0.07]);

    // 5-8: 4 Brushed brass leg ferrules grounded flush at y = 0.03
    const ferruleGeo = new THREE.CylinderGeometry(0.0245, 0.0225, 0.065, 18);
    registerMesh(ferruleGeo, brassMat, ferrulesGroup, [-0.438, 0.033, 0.402], [0.09, 0, -0.07]);
    registerMesh(ferruleGeo, brassMat, ferrulesGroup, [0.438, 0.033, 0.402], [0.09, 0, 0.07]);
    registerMesh(ferruleGeo, brassMat, ferrulesGroup, [-0.438, 0.033, -0.408], [-0.12, 0, -0.07]);
    registerMesh(ferruleGeo, brassMat, ferrulesGroup, [0.438, 0.033, -0.408], [-0.12, 0, 0.07]);

    // 9: Seat chassis rails & underside joinery slats
    const sideRailGeo = new THREE.BoxGeometry(0.055, 0.062, 0.84);
    registerMesh(sideRailGeo, woodMat, frameGroup, [-0.41, 0.44, 0]);
    registerMesh(sideRailGeo, woodMat, frameGroup, [0.41, 0.44, 0]);
    const crossRailGeo = new THREE.BoxGeometry(0.84, 0.056, 0.055);
    registerMesh(crossRailGeo, woodMat, frameGroup, [0, 0.44, 0.36]);
    registerMesh(crossRailGeo, woodMat, frameGroup, [0, 0.44, -0.36]);
    registerMesh(crossRailGeo, woodMat, frameGroup, [0, 0.44, 0]);

    // 10: Sculpted timber armrests + vertical posts + brass joinery dowels
    const armGeo = createRoundedCushionGeometry(0.078, 0.048, 0.86, 0.02);
    registerMesh(armGeo, woodMat, armsGroup, [-0.44, 0.72, -0.02], [0.03, 0, 0]);
    registerMesh(armGeo, woodMat, armsGroup, [0.44, 0.72, -0.02], [0.03, 0, 0]);

    const frontPostGeo = new THREE.CylinderGeometry(0.026, 0.03, 0.28, 16);
    registerMesh(frontPostGeo, woodMat, armsGroup, [-0.425, 0.58, 0.34], [-0.06, 0, 0]);
    registerMesh(frontPostGeo, woodMat, armsGroup, [0.425, 0.58, 0.34], [-0.06, 0, 0]);

    const rearPostGeo = new THREE.CylinderGeometry(0.026, 0.03, 0.36, 16);
    registerMesh(rearPostGeo, woodMat, armsGroup, [-0.425, 0.62, -0.35], [-0.18, 0, 0]);
    registerMesh(rearPostGeo, woodMat, armsGroup, [0.425, 0.62, -0.35], [-0.18, 0, 0]);

    const dowelGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 12);
    registerMesh(dowelGeo, brassMat, armsGroup, [-0.44, 0.715, 0.33], [0, 0, Math.PI / 2]);
    registerMesh(dowelGeo, brassMat, armsGroup, [0.44, 0.715, 0.33], [0, 0, Math.PI / 2]);

    // 11: Contoured seat cushion
    const seatGeo = createRoundedCushionGeometry(0.76, 0.16, 0.78, 0.07);
    registerMesh(seatGeo, fabricMat, seatGroup, [0, 0.55, 0.04], [-0.04, 0, 0]);

    // 12: Reclined ergonomic backrest cushion + lumbar pillow
    const backGeo = createRoundedCushionGeometry(0.75, 0.64, 0.16, 0.075);
    registerMesh(backGeo, fabricMat, backGroup, [0, 0.9, -0.32], [-0.22, 0, 0]);

    const pillowGeo = createRoundedCushionGeometry(0.58, 0.22, 0.12, 0.06);
    registerMesh(pillowGeo, fabricMat, pillowGroup, [0, 0.71, -0.17], [-0.18, 0, 0]);

    // OrbitControls (damping disabled on software WebGL for immediate crisp settling)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.65;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.update();

    // Scratch reusable vectors (zero GC in render loop)
    const desiredCamPos = new THREE.Vector3(...CAMERA_PRESETS.hero.pos);
    const desiredTarget = new THREE.Vector3(...CAMERA_PRESETS.hero.target);
    let camTransitionActive = false;
    let currentExploded = 0;

    // Cancel camera preset transition immediately on manual drag
    controls.addEventListener('start', () => {
      camTransitionActive = false;
    });

    // Software-WebGL afterDraw + coalesced on-demand requestRender
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastTimestamp = performance.now();

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTimestamp) / 1000));
        lastTimestamp = now;

        // Smoothly damp exploded view separation
        const targetExploded = explodedRef.current;
        if (isSoftwareGl) {
          currentExploded = targetExploded;
        } else {
          currentExploded = THREE.MathUtils.damp(currentExploded, targetExploded, 10, dt);
        }
        const e = currentExploded;
        seatGroup.position.set(0, e * 0.24, e * 0.08);
        backGroup.position.set(0, e * 0.44, -e * 0.34);
        pillowGroup.position.set(0, e * 0.36, -e * 0.08);
        armsGroup.position.set(0, e * 0.14, 0);
        ferrulesGroup.position.set(0, -e * 0.08, 0);
        // Scale left/right arms outward gently
        armsGroup.scale.set(1 + e * 0.18, 1, 1);

        // Smooth camera preset transition
        let stillAnimating = Math.abs(currentExploded - targetExploded) > 0.003;
        if (camTransitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            camTransitionActive = false;
          } else {
            const alpha = 1 - Math.exp(-8 * dt);
            camera.position.lerp(desiredCamPos, alpha);
            controls.target.lerp(desiredTarget, alpha);
            if (
              camera.position.distanceTo(desiredCamPos) < 0.015 &&
              controls.target.distanceTo(desiredTarget) < 0.015
            ) {
              camera.position.copy(desiredCamPos);
              controls.target.copy(desiredTarget);
              camTransitionActive = false;
            } else {
              stillAnimating = true;
            }
          }
        }

        const controlsChanged = controls.update();
        if (controlsChanged && !isSoftwareGl) {
          stillAnimating = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillAnimating) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    // Expose imperative hooks to React state
    requestRenderRef.current = requestRender;
    applyMaterialRef.current = (nextFinish, nextWireframe) => {
      const nextWoodTex = createWoodTextures(nextFinish.woodHex, maxAniso);
      woodTextures.map.dispose();
      woodTextures.bumpMap.dispose();
      woodTextures = nextWoodTex;

      const nextFabricTex = createFabricTextures(nextFinish.fabricHex, maxAniso);
      fabricTextures.map.dispose();
      fabricTextures.bumpMap.dispose();
      fabricTextures = nextFabricTex;

      woodMat.map = woodTextures.map;
      woodMat.bumpMap = woodTextures.bumpMap;
      woodMat.wireframe = nextWireframe;
      woodMat.needsUpdate = true;

      fabricMat.map = fabricTextures.map;
      fabricMat.bumpMap = fabricTextures.bumpMap;
      fabricMat.wireframe = nextWireframe;
      fabricMat.needsUpdate = true;

      brassMat.color.set(nextFinish.metalHex);
      brassMat.wireframe = nextWireframe;
      brassMat.needsUpdate = true;

      requestRender();
    };

    setCameraTargetRef.current = (presetId) => {
      const preset = CAMERA_PRESETS[presetId];
      desiredCamPos.set(...preset.pos);
      desiredTarget.set(...preset.target);
      camTransitionActive = true;
      requestRender();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometriesToDispose.forEach((g) => g.dispose());
      woodTextures.map.dispose();
      woodTextures.bumpMap.dispose();
      fabricTextures.map.dispose();
      fabricTextures.bumpMap.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      woodMat.dispose();
      fabricMat.dispose();
      brassMat.dispose();
      plinthMat.dispose();
      shadowPlaneMat.dispose();
      renderer.dispose();
    };
  }, []);

  // Sync finish & wireframe into existing WebGL scene without remounting
  useEffect(() => {
    finishRef.current = finish;
    wireframeRef.current = wireframe;
    applyMaterialRef.current(finish, wireframe);
  }, [finish, wireframe]);

  // Sync exploded slider into WebGL scene
  useEffect(() => {
    explodedRef.current = exploded;
    requestRenderRef.current();
  }, [exploded]);

  const handlePresetClick = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTargetRef.current(preset);
  };

  const handleReset = () => {
    setExploded(0);
    setWireframe(false);
    setCameraPreset('hero');
    setCameraTargetRef.current('hero');
  };

  return (
    <div className="relative bg-[#F2EFE9] rounded-xl border border-[#E4E0D8] overflow-hidden">
      {/* Top Semantic Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#FFFFFF] border-b border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-[#171715]">{productTitle}</span>
          <span aria-hidden="true" className="text-[#575651]">·</span>
          <span className="font-mono text-[#575651] tabular-nums">{productSku}</span>
          <span aria-hidden="true" className="text-[#575651]">·</span>
          <span className="text-[#575651]">Real-Time Three.js PBR</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#575651] tabular-nums">
          <span>12-Part Composite Mesh</span>
          <span aria-hidden="true">·</span>
          <span>14,820 tris · 1.8 MB Draco glTF</span>
        </div>
      </div>

      {/* Dedicated Unobstructed WebGL Canvas Viewport */}
      <div className="relative h-[440px] sm:h-[520px] w-full">
        <div ref={mountRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 bg-[#F2EFE9] flex flex-col items-center justify-center text-center p-6">
            <p className="font-display text-base font-semibold text-[#171715]">
              WebGL context paused
            </p>
            <p className="text-xs text-[#575651] mt-1">
              Switch to the 360° Canvas Render Sequence tab for zero-GPU playback.
            </p>
          </div>
        )}

        {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion, No backdrop-filter over WebGL) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[820px] flex flex-col items-center z-10 pointer-events-none">
          <button
            type="button"
            onClick={() => setHudCollapsed((c) => !c)}
            aria-expanded={!hudCollapsed}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium text-[#171715] bg-[#FFFFFF] border border-[#E4E0D8] rounded-md shadow-xs hover:bg-[#F7F6F3] transition-colors"
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Show 3D Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Hide Controls
              </>
            )}
          </button>

          {!hudCollapsed && (
            <div className="pointer-events-auto w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-lg px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3">
              {/* Exploded View Slider */}
              <div className="flex items-center gap-2.5 min-w-[170px] flex-1">
                <label
                  htmlFor="three-exploded-slider"
                  className="text-xs font-medium text-[#171715] whitespace-nowrap"
                >
                  Exploded View
                </label>
                <input
                  id="three-exploded-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={exploded}
                  onChange={(e) => setExploded(Number(e.target.value))}
                  className="w-full accent-[#234B6E]"
                />
                <span className="font-mono text-[11px] text-[#575651] tabular-nums w-8 text-right">
                  {Math.round(exploded * 100)}%
                </span>
              </div>

              {/* Camera Presets */}
              <div
                role="group"
                aria-label="3D camera presets"
                className="flex items-center gap-1 p-0.5 bg-[#F7F6F3] border border-[#E4E0D8] rounded-md"
              >
                {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetId) => {
                  const active = cameraPreset === presetId;
                  return (
                    <button
                      key={presetId}
                      type="button"
                      onClick={() => handlePresetClick(presetId)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#171715] text-white'
                          : 'text-[#575651] hover:text-[#171715]'
                      }`}
                    >
                      {CAMERA_PRESETS[presetId].label}
                    </button>
                  );
                })}
              </div>

              {/* Wireframe & Reset */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  aria-pressed={wireframe}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    wireframe
                      ? 'bg-[#234B6E] text-white border-[#234B6E]'
                      : 'bg-[#F7F6F3] text-[#171715] border-[#E4E0D8] hover:bg-[#EFECE7]'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Mesh Topology
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset 3D viewer"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
