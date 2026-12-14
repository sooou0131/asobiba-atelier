import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, Moon, Plus, Sparkles, Sun, Sunset, Trash2, Upload, type LucideIcon } from 'lucide-react';
import type { LightingMood, MaterialFinish, PrimitiveKind, Scene3DPrimitive } from '../../types';
import { useApp } from '../../store/AppContext';
import { saveBlobData } from '../../storage/localDb';
import { fileToDataUrl } from '../../sync/onlineServices';
import { PrimitiveIcon } from '../common/AppIcons';

const PRIMITIVE_CHOICES: Array<{ kind: PrimitiveKind; label: string }> = [
  { kind: 'torusknot', label: '結び目' },
  { kind: 'icosahedron', label: '結晶プリズム' },
  { kind: 'torus', label: '浮遊リング' },
  { kind: 'sphere', label: 'ガラス球' },
  { kind: 'box', label: 'ブロック' },
  { kind: 'capsule', label: 'カプセル' },
];

const FINISH_CHOICES: Array<{ id: MaterialFinish; label: string }> = [
  { id: 'liquid-glass', label: 'リキッドガラス' },
  { id: 'matte-clay', label: 'マットクレイ' },
  { id: 'glossy-ceramic', label: '艶セラミック' },
  { id: 'hologram-wire', label: 'ワイヤーフレーム' },
];

const LIGHTING_CHOICES: Array<{ id: LightingMood; label: string; Icon: LucideIcon }> = [
  { id: 'studio-day', label: 'スタジオ昼', Icon: Sun },
  { id: 'golden-hour', label: '夕暮れ', Icon: Sunset },
  { id: 'twilight-harbor', label: '夜の港', Icon: Moon },
];

function makePreviewGeometry(kind: PrimitiveKind): THREE.BufferGeometry {
  switch (kind) {
    case 'torusknot':
      return new THREE.TorusKnotGeometry(0.56, 0.18, 84, 14);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.66, 0);
    case 'torus':
      return new THREE.TorusGeometry(0.6, 0.19, 18, 48);
    case 'sphere':
      return new THREE.SphereGeometry(0.62, 28, 28);
    case 'box':
      return new THREE.BoxGeometry(0.9, 0.9, 0.9);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.42, 0.56, 10, 18);
  }
}

export const Model3DWorkshop: React.FC = () => {
  const { theme, updateTheme, pushToast, playSound } = useApp();
  const s3d = theme.scene3d;

  const [newKind, setNewKind] = useState<PrimitiveKind>('icosahedron');
  const [newColor, setNewColor] = useState('#2a9d8f');
  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const [previewFallback, setPreviewFallback] = useState(false);

  const previewKey = JSON.stringify({
    finish: s3d.finish,
    lighting: s3d.lighting,
    primitives: s3d.primitives,
    bg: theme.backgroundEngine,
  });

  useEffect(() => {
    const container = previewMountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setPreviewFallback(true);
      return;
    }

    const w = container.clientWidth || 320;
    const h = container.clientHeight || 200;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / Math.max(h, 1), 0.1, 60);
    camera.position.set(0, 0.4, 5.2);

    scene.add(new THREE.AmbientLight('#ffffff', 1.1));
    const dir = new THREE.DirectionalLight(
      s3d.lighting === 'golden-hour' ? '#ffd099' : s3d.lighting === 'twilight-harbor' ? '#7dc4e4' : '#ffffff',
      2.1
    );
    dir.position.set(3, 4, 4);
    scene.add(dir);

    const root = new THREE.Group();
    scene.add(root);

    const meshes: THREE.Mesh[] = [];
    s3d.primitives.forEach((prim, idx) => {
      const geo = makePreviewGeometry(prim.kind);
      const col = new THREE.Color(prim.color);
      const mat =
        s3d.finish === 'hologram-wire'
          ? new THREE.MeshBasicMaterial({ color: col, wireframe: true })
          : s3d.finish === 'liquid-glass'
            ? new THREE.MeshPhysicalMaterial({
                color: col,
                roughness: 0.15,
                transmission: 0.55,
                clearcoat: 1,
                transparent: true,
                opacity: 0.9,
              })
            : new THREE.MeshStandardMaterial({
                color: col,
                roughness: s3d.finish === 'glossy-ceramic' ? 0.2 : 0.72,
              });
      const m = new THREE.Mesh(geo, mat);
      const angle = (idx / Math.max(1, s3d.primitives.length)) * Math.PI * 2;
      m.position.set(Math.cos(angle) * 1.35, Math.sin(angle * 2) * 0.35, Math.sin(angle) * 0.9);
      m.scale.setScalar(prim.scale * 0.78);
      root.add(m);
      meshes.push(m);
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let orbitY = 0;
    let orbitX = 0.12;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      orbitY += (e.clientX - lastX) * 0.012;
      orbitX = Math.max(-0.8, Math.min(0.8, orbitX + (e.clientY - lastY) * 0.01));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf = 0;
    const renderLoop = () => {
      if (!dragging) {
        orbitY += 0.006 * Math.max(0.2, s3d.rotationSpeed);
      }
      root.rotation.y = orbitY;
      root.rotation.x = orbitX;
      meshes.forEach((m, i) => {
        m.rotation.x += 0.008;
        m.rotation.y += 0.01 * (i % 2 === 0 ? 1 : -1);
      });
      renderer.render(scene, camera);
      raf = requestAnimationFrame(renderLoop);
    };
    raf = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
    };
  }, [previewKey, s3d.rotationSpeed]);

  const updateScene3d = (patch: Partial<typeof s3d>) => {
    updateTheme({ scene3d: { ...s3d, ...patch } });
  };

  const handleAddPrimitive = () => {
    const meta = PRIMITIVE_CHOICES.find((c) => c.kind === newKind);
    const prim: Scene3DPrimitive = {
      id: `prim-${Date.now().toString(36)}`,
      label: `${meta?.label ?? newKind}`,
      kind: newKind,
      color: newColor,
      position: [
        Number(((Math.random() - 0.5) * 3.8).toFixed(2)),
        Number(((Math.random() - 0.5) * 2.2).toFixed(2)),
        Number((-1.8 + Math.random() * 1.8).toFixed(2)),
      ],
      scale: 0.78,
      speed: Number((0.6 + Math.random() * 0.8).toFixed(2)),
    };
    playSound('pop');
    updateScene3d({ primitives: [...s3d.primitives, prim] });
    if (theme.backgroundEngine !== 'prism-playground' && theme.backgroundEngine !== 'study-island') {
      updateTheme({
        backgroundEngine: 'prism-playground',
        scene3d: { ...s3d, primitives: [...s3d.primitives, prim] },
      });
    }
    pushToast(`3Dオブジェクト「${prim.label}」を追加しました`, 'success');
  };

  const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const blobId = `glb-${Date.now()}`;
      await saveBlobData({
        id: blobId,
        name: file.name,
        mimeType: file.type || 'model/gltf-binary',
        dataUrl,
        createdAt: new Date().toISOString(),
      });
      updateTheme({
        backgroundEngine:
          theme.backgroundEngine === 'study-island' ? 'study-island' : 'prism-playground',
        scene3d: {
          ...s3d,
          customGlbBlobId: blobId,
          customGlbName: file.name,
        },
      });
      pushToast(`3Dモデル「${file.name}」をローカル保存して配置しました`, 'success');
    } catch {
      pushToast('.glb / .gltf モデルの読み込みに失敗しました', 'warning');
    }
  };

  return (
    <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1rem' }}>
          <Box size={17} style={{ color: 'var(--accent)' }} />
          3Dモデリング & ジオラマラボ
        </strong>
        <span className="pill-badge teal">Three.js WebGL</span>
      </div>

      {/* Direct Interactive 3D Orbit Stage */}
      <div
        className="surface-subtle"
        style={{
          position: 'relative',
          height: 205,
          overflow: 'hidden',
          cursor: 'grab',
          background:
            s3d.lighting === 'twilight-harbor'
              ? 'linear-gradient(145deg, #16222c, #243847)'
              : 'linear-gradient(145deg, rgba(242,125,66,0.14), rgba(42,157,143,0.14))',
        }}
      >
        {!previewFallback && (
          <div ref={previewMountRef} style={{ width: '100%', height: '100%' }} />
        )}
        <span
          className="pill-badge"
          style={{ position: 'absolute', bottom: 8, left: 10, fontSize: '0.7rem', pointerEvents: 'none' }}
        >
          ドラッグで3D回転プレビュー ({s3d.primitives.length}体)
        </span>
      </div>

      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        背景上の3Dパーツも空きスペースをクリックして直接弾ませることができます。
      </p>

      {/* Material Finish & Lighting */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)' }}>マテリアル質感</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {FINISH_CHOICES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`swatch-chip ${s3d.finish === f.id ? 'active' : ''}`}
              onClick={() => updateScene3d({ finish: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)' }}>ライティング演出</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {LIGHTING_CHOICES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`swatch-chip ${s3d.lighting === id ? 'active' : ''}`}
              onClick={() => updateScene3d({ lighting: id })}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Motion Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span>回転スピード: <strong>{s3d.rotationSpeed.toFixed(2)}x</strong></span>
          <input
            type="range"
            min={0}
            max={2.4}
            step={0.05}
            value={s3d.rotationSpeed}
            onChange={(e) => updateScene3d({ rotationSpeed: Number(e.target.value) })}
            className="atelier-range"
          />
        </label>

        <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span>浮遊の揺れ幅: <strong>{s3d.floatAmplitude.toFixed(2)}x</strong></span>
          <input
            type="range"
            min={0}
            max={2.2}
            step={0.05}
            value={s3d.floatAmplitude}
            onChange={(e) => updateScene3d({ floatAmplitude: Number(e.target.value) })}
            className="atelier-range"
          />
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className={s3d.mouseParallax ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '6px 12px', fontSize: '0.78rem' }}
          onClick={() => updateScene3d({ mouseParallax: !s3d.mouseParallax })}
        >
          視差パララックス {s3d.mouseParallax ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          className={s3d.showStars ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '6px 12px', fontSize: '0.78rem' }}
          onClick={() => updateScene3d({ showStars: !s3d.showStars })}
        >
          <Sparkles size={13} /> 星屑パーティクル {s3d.showStars ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Add 3D Primitive Builder */}
      <div className="surface-subtle" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong style={{ fontSize: '0.84rem' }}>3Dオブジェクトを配置</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <select
            className="field-select"
            value={newKind}
            onChange={(e) => setNewKind(e.target.value as PrimitiveKind)}
            style={{ flex: '1 1 130px' }}
          >
            {PRIMITIVE_CHOICES.map((p) => (
              <option key={p.kind} value={p.kind}>
                {p.label}
              </option>
            ))}
          </select>

          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            aria-label="3Dパーツの色"
            style={{ width: 38, height: 38, borderRadius: 10, border: 'none', cursor: 'pointer' }}
          />

          <button
            id="add-3d-primitive-btn"
            type="button"
            className="btn-primary"
            onClick={handleAddPrimitive}
            style={{ padding: '8px 14px', fontSize: '0.82rem' }}
          >
            <Plus size={14} /> 追加
          </button>
        </div>

        {/* Active primitives list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          {s3d.primitives.map((prim) => (
            <div
              key={prim.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 8px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span className="swatch-dot" style={{ background: prim.color }} />
                <PrimitiveIcon kind={prim.kind} size={13} />
                <strong>{prim.label}</strong>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="range"
                  min={0.35}
                  max={1.6}
                  step={0.05}
                  value={prim.scale}
                  onChange={(e) =>
                    updateScene3d({
                      primitives: s3d.primitives.map((p) =>
                        p.id === prim.id ? { ...p, scale: Number(e.target.value) } : p
                      ),
                    })
                  }
                  style={{ width: 64 }}
                  aria-label={`${prim.label}サイズ`}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateScene3d({
                      primitives: s3d.primitives.filter((p) => p.id !== prim.id),
                    })
                  }
                  style={{ color: '#dc2626' }}
                  aria-label={`${prim.label}を削除`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom GLB / GLTF Upload */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: '0.82rem' }}>
          <Upload size={14} /> .glb / .gltf モデルを読み込む
          <input type="file" accept=".glb,.gltf" onChange={handleGlbUpload} style={{ display: 'none' }} />
        </label>
        {s3d.customGlbName && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem' }}>
            <span className="pill-badge teal">{s3d.customGlbName}</span>
            <button
              type="button"
              onClick={() => updateScene3d({ customGlbBlobId: null, customGlbName: null })}
              style={{ color: '#dc2626' }}
            >
              解除
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
