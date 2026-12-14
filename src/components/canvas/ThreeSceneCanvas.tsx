import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MaterialFinish, PaletteId, PrimitiveKind, Scene3DConfig } from '../../types';
import { loadBlobData } from '../../storage/localDb';

interface ThreeSceneCanvasProps {
  mode: 'prism-playground' | 'study-island';
  sceneConfig: Scene3DConfig;
  palette: PaletteId;
  polarity: 'light' | 'dark';
  onShapeBounce?: (label: string) => void;
}

function createGeometryForKind(kind: PrimitiveKind): THREE.BufferGeometry {
  switch (kind) {
    case 'torusknot':
      return new THREE.TorusKnotGeometry(0.68, 0.22, 110, 18);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.84, 0);
    case 'torus':
      return new THREE.TorusGeometry(0.75, 0.24, 24, 64);
    case 'sphere':
      return new THREE.SphereGeometry(0.78, 36, 36);
    case 'box':
      return new THREE.BoxGeometry(1.12, 1.12, 1.12);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.52, 0.72, 12, 24);
  }
}

function createMaterialForFinish(colorHex: string, finish: MaterialFinish): THREE.Material {
  const color = new THREE.Color(colorHex);
  if (finish === 'liquid-glass') {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.12,
      metalness: 0.04,
      transmission: 0.62,
      thickness: 1.1,
      ior: 1.46,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.88,
    });
  }
  if (finish === 'glossy-ceramic') {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
  }
  if (finish === 'hologram-wire') {
    return new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    });
  }
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.04,
    flatShading: false,
  });
}

function buildStudyIslandGroup(finish: MaterialFinish): {
  group: THREE.Group;
  steamParticles: THREE.Mesh[];
  orbitMoon: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Base floating rock cone
  const rockGeo = new THREE.ConeGeometry(2.05, 1.75, 7);
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#9b8b7a',
    roughness: 0.85,
    flatShading: true,
  });
  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.rotation.x = Math.PI;
  rock.position.y = -1.1;
  group.add(rock);

  // Top grassy/meadow platform
  const topGeo = new THREE.CylinderGeometry(2.15, 1.98, 0.42, 14);
  const topMat = new THREE.MeshStandardMaterial({
    color: '#6ca37c',
    roughness: 0.72,
    flatShading: true,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = -0.15;
  group.add(top);

  // Wooden study desk plate
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.12, 1.1),
    new THREE.MeshStandardMaterial({ color: '#d7a472', roughness: 0.58 })
  );
  desk.position.set(-0.1, 0.24, 0.05);
  group.add(desk);

  // Stack of colorful notebooks
  const bookColors = ['#e76f51', '#2a9d8f', '#f5b841'];
  bookColors.forEach((hex, idx) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.1, 0.46),
      createMaterialForFinish(hex, finish === 'hologram-wire' ? 'hologram-wire' : 'matte-clay')
    );
    book.position.set(-0.38, 0.35 + idx * 0.105, 0.08);
    book.rotation.y = (idx - 1) * 0.14;
    group.add(book);
  });

  // Mini articulated desk lamp + warm bulb
  const lampStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.75, 10),
    new THREE.MeshStandardMaterial({ color: '#424b57', metalness: 0.5, roughness: 0.35 })
  );
  lampStand.position.set(0.55, 0.65, -0.2);
  lampStand.rotation.z = 0.18;
  group.add(lampStand);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.28, 16),
    new THREE.MeshStandardMaterial({ color: '#f27d42', roughness: 0.4 })
  );
  lampShade.position.set(0.38, 0.98, -0.15);
  lampShade.rotation.z = -0.55;
  group.add(lampShade);

  const lampGlow = new THREE.PointLight('#ffbe5c', 3.5, 5.5);
  lampGlow.position.set(0.25, 0.85, -0.05);
  group.add(lampGlow);

  // Matcha mug + steam spheres
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.3 })
  );
  mug.position.set(0.32, 0.42, 0.32);
  group.add(mug);

  const steamParticles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.05 + i * 0.012, 12, 12),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.55 - i * 0.1,
        roughness: 0.9,
      })
    );
    puff.position.set(0.32, 0.65 + i * 0.18, 0.32);
    group.add(puff);
    steamParticles.push(puff);
  }

  // Orbiting mini prism moon
  const orbitMoon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    createMaterialForFinish('#5bc0be', 'liquid-glass')
  );
  orbitMoon.position.set(2.3, 1.15, 0);
  group.add(orbitMoon);

  group.position.set(0.65, -0.25, -0.8);
  return { group, steamParticles, orbitMoon };
}

export const ThreeSceneCanvas: React.FC<ThreeSceneCanvasProps> = ({
  mode,
  sceneConfig,
  polarity,
  onShapeBounce,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const configRef = useRef(sceneConfig);
  configRef.current = sceneConfig;
  const bounceCallbackRef = useRef(onShapeBounce);
  bounceCallbackRef.current = onShapeBounce;

  const primitivesKey = JSON.stringify({
    mode,
    finish: sceneConfig.finish,
    lighting: sceneConfig.lighting,
    showStars: sceneConfig.showStars,
    customGlbBlobId: sceneConfig.customGlbBlobId,
    primitives: sceneConfig.primitives,
    polarity,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = polarity === 'dark' ? 0.98 : 1.14;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.35, 6.2);

    // Lighting rig based on lighting mood
    const ambientIntensity =
      sceneConfig.lighting === 'twilight-harbor' ? 0.65 : polarity === 'dark' ? 0.72 : 1.15;
    const ambient = new THREE.AmbientLight('#ffffff', ambientIntensity);
    scene.add(ambient);

    const keyColor =
      sceneConfig.lighting === 'golden-hour'
        ? '#ffd099'
        : sceneConfig.lighting === 'twilight-harbor'
          ? '#7dc4e4'
          : '#fff9f0';
    const keyLight = new THREE.DirectionalLight(keyColor, 2.2);
    keyLight.position.set(4.5, 5.5, 4.2);
    scene.add(keyLight);

    const rimColor =
      sceneConfig.lighting === 'golden-hour'
        ? '#f27d42'
        : sceneConfig.lighting === 'twilight-harbor'
          ? '#f5b841'
          : '#4cc9b0';
    const rimLight = new THREE.PointLight(rimColor, 4.5, 18);
    rimLight.position.set(-4.2, -1.8, 3.0);
    scene.add(rimLight);

    // Optional twinkling starfield
    let starPoints: THREE.Points | null = null;
    if (sceneConfig.showStars) {
      const starCount = 180;
      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 22;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
        positions[i * 3 + 2] = -3 - Math.random() * 8;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const starMat = new THREE.PointsMaterial({
        color: polarity === 'dark' ? '#fff4d6' : '#e76f51',
        size: 0.08,
        transparent: true,
        opacity: 0.72,
      });
      starPoints = new THREE.Points(starGeo, starMat);
      scene.add(starPoints);
    }

    // Interactive primitives
    interface TrackedShape {
      mesh: THREE.Mesh;
      basePos: [number, number, number];
      baseScale: number;
      speed: number;
      label: string;
      bounceVelocity: number;
      bounceOffset: number;
    }

    const trackedShapes: TrackedShape[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    sceneConfig.primitives.forEach((prim, index) => {
      const geo = createGeometryForKind(prim.kind);
      const mat = createMaterialForFinish(prim.color, sceneConfig.finish);
      const mesh = new THREE.Mesh(geo, mat);
      const px = mode === 'study-island' ? prim.position[0] * 1.35 : prim.position[0];
      const py = prim.position[1];
      const pz = mode === 'study-island' ? prim.position[2] - 1.2 : prim.position[2];
      mesh.position.set(px, py, pz);
      mesh.scale.setScalar(prim.scale);
      mesh.userData = { shapeIdx: index, label: prim.label };
      scene.add(mesh);
      clickableMeshes.push(mesh);
      trackedShapes.push({
        mesh,
        basePos: [px, py, pz],
        baseScale: prim.scale,
        speed: prim.speed,
        label: prim.label,
        bounceVelocity: 0,
        bounceOffset: 0,
      });
    });

    // Optional Study Island Diorama
    let islandData: ReturnType<typeof buildStudyIslandGroup> | null = null;
    if (mode === 'study-island') {
      islandData = buildStudyIslandGroup(sceneConfig.finish);
      scene.add(islandData.group);
    }

    // Optional Custom GLB Model loaded from IndexedDB
    let customModelGroup: THREE.Object3D | null = null;
    let disposed = false;
    if (sceneConfig.customGlbBlobId) {
      void loadBlobData(sceneConfig.customGlbBlobId).then((blob) => {
        if (disposed || !blob?.dataUrl) return;
        const loader = new GLTFLoader();
        loader.load(
          blob.dataUrl,
          (gltf) => {
            if (disposed) return;
            const obj = gltf.scene;
            const box = new THREE.Box3().setFromObject(obj);
            const size = new THREE.Vector3();
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z, 0.001);
            const targetScale = 2.2 / maxDim;
            obj.scale.setScalar(targetScale);
            const center = new THREE.Vector3();
            box.getCenter(center);
            obj.position.sub(center.multiplyScalar(targetScale));
            obj.position.x += mode === 'study-island' ? -1.8 : 0;
            scene.add(obj);
            customModelGroup = obj;
          },
          undefined,
          () => {}
        );
      });
    }

    // Pointer parallax + Raycaster click-to-bounce
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerTarget.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== renderer.domElement) return;
      ndc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      ndc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const idx = hitObj.userData?.shapeIdx as number | undefined;
        if (typeof idx === 'number' && trackedShapes[idx]) {
          trackedShapes[idx].bounceVelocity = 0.24;
          bounceCallbackRef.current?.(trackedShapes[idx].label);
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let time = 0;
    let last = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const cfg = configRef.current;
      time += dt;

      if (cfg.mouseParallax) {
        pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
        pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;
        camera.position.x = pointerSmooth.x * 0.55;
        camera.position.y = 0.35 + pointerSmooth.y * 0.35;
        camera.lookAt(0, 0, -0.5);
      }

      trackedShapes.forEach((item, idx) => {
        item.mesh.rotation.x += dt * 0.35 * item.speed * cfg.rotationSpeed;
        item.mesh.rotation.y += dt * 0.48 * item.speed * cfg.rotationSpeed;

        // Spring bounce physics
        if (Math.abs(item.bounceVelocity) > 0.001 || Math.abs(item.bounceOffset) > 0.001) {
          item.bounceOffset += item.bounceVelocity;
          item.bounceVelocity -= item.bounceOffset * 0.16;
          item.bounceVelocity *= 0.86;
        }
        const scalePop = 1 + Math.max(0, item.bounceOffset * 0.45);
        item.mesh.scale.setScalar(item.baseScale * scalePop);

        item.mesh.position.y =
          item.basePos[1] +
          Math.sin(time * 1.15 * item.speed + idx * 1.4) * 0.18 * cfg.floatAmplitude +
          item.bounceOffset * 0.55;
      });

      if (islandData) {
        islandData.group.rotation.y = Math.sin(time * 0.35) * 0.25 + pointerSmooth.x * 0.25;
        islandData.group.position.y = -0.25 + Math.sin(time * 0.9) * 0.1 * cfg.floatAmplitude;
        islandData.orbitMoon.position.x = Math.cos(time * 0.9) * 2.3;
        islandData.orbitMoon.position.z = Math.sin(time * 0.9) * 1.5;
        islandData.orbitMoon.rotation.y += dt * 1.1;
        islandData.steamParticles.forEach((puff, i) => {
          const cycle = (time * 0.55 + i * 0.25) % 1;
          puff.position.y = 0.58 + cycle * 0.72;
          puff.position.x = 0.32 + Math.sin(time * 2 + i) * 0.04;
          (puff.material as THREE.MeshStandardMaterial).opacity = (1 - cycle) * 0.55;
        });
      }

      if (customModelGroup) {
        customModelGroup.rotation.y += dt * 0.55 * cfg.rotationSpeed;
        customModelGroup.position.y = Math.sin(time * 1.1) * 0.14 * cfg.floatAmplitude;
      }

      if (starPoints) {
        starPoints.rotation.y += dt * 0.025;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
    };
  }, [primitivesKey]);

  if (webglFailed) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            polarity === 'dark'
              ? 'radial-gradient(circle at 30% 25%, rgba(44,182,168,0.28), #121c22 72%)'
              : 'radial-gradient(circle at 28% 22%, rgba(242,125,66,0.22), #fbf8f3 75%)',
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  );
};
