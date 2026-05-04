import React, { useState, Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  OrbitControls, Environment, ContactShadows,
  Html, MeshReflectorMaterial,
} from '@react-three/drei';
import * as THREE from 'three';


/* ================================================================== */
/*  Helpers: resolve consistent dimensions from CAD data               */
/* ================================================================== */

function resolveDims(cadData) {
  const envelope = cadData?.assembly?.overall_envelope || {};
  const comps = cadData?.components || [];

  // Start with defaults for 33kV CT
  const d = {
    total_height: 1325,
    tank_width: 310,
    tank_depth: 410,
    tank_height: 530,
    base_height: 80,
    insulator_height: 550,
    top_section_height: 165,
  };

  // Read from enriched components (most reliable source)
  for (const c of comps) {
    const cd = c.dimensions || {};
    const id = c.id || '';
    if (id === 'tank_body') {
      if (cd.width) d.tank_width = cd.width;
      if (cd.depth) d.tank_depth = cd.depth;
      if (cd.height) d.tank_height = cd.height;
    } else if (id === 'base_frame') {
      if (cd.height) d.base_height = cd.height;
    } else if (id === 'porcelain_insulator') {
      if (cd.total_height) d.insulator_height = cd.total_height;
    }
  }

  // Override from envelope if available
  if (envelope.total_height) d.total_height = envelope.total_height;

  // CRITICAL: compute tank_height as residual to ensure proportions
  const cover = 5;
  const computedTank = d.total_height - d.base_height - cover - d.insulator_height - d.top_section_height;
  if (computedTank > 100) {
    d.tank_height = computedTank;
  }

  // Sanity: for CT/PT, insulator should be >= tank height
  if (d.tank_height > d.insulator_height * 1.2) {
    d.tank_height = Math.round(d.insulator_height * 0.75);
  }

  return d;
}


/* ================================================================== */
/*  Sub-models: Oil-Type CT (Outdoor)                                  */
/* ================================================================== */

function OilTypeCT({ dims, wireframe }) {
  const S = 0.001;
  const tankW = dims.tank_width * S;
  const tankD = dims.tank_depth * S;
  const tankH = dims.tank_height * S;
  const baseH = dims.base_height * S;
  const insH  = dims.insulator_height * S;
  const topH  = dims.top_section_height * S;

  // Scale sub-components relative to tank width
  const insBodyR = tankW * 0.2;
  const insShedR = tankW * 0.26;
  const topHeadR = tankW * 0.22;

  const totalH = baseH + tankH + 0.005 + insH + topH;
  const yBase = -totalH / 2;

  const shedCount = 6;

  return (
    <group>
      {/* === Base Frame === */}
      <mesh position={[0, yBase + baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[tankW * 1.1, baseH, tankD * 1.1]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} wireframe={wireframe} />
      </mesh>
      {[-1, 1].map((side, i) => (
        <mesh key={i} position={[0, yBase + baseH * 0.15, side * (tankD / 2 + 0.008)]} castShadow>
          <boxGeometry args={[tankW * 1.15, baseH * 0.3, 0.006]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} wireframe={wireframe} />
        </mesh>
      ))}

      {/* === Tank Body === */}
      <mesh position={[0, yBase + baseH + tankH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[tankW, tankH, tankD]} />
        <meshPhysicalMaterial
          color="#78909c" metalness={0.85} roughness={0.2}
          envMapIntensity={1.8} clearcoat={0.6} clearcoatRoughness={0.1}
          wireframe={wireframe}
        />
      </mesh>

      {/* Tank flange + cover */}
      <mesh position={[0, yBase + baseH + tankH + 0.002, 0]} castShadow>
        <boxGeometry args={[tankW + 0.008, 0.004, tankD + 0.008]} />
        <meshStandardMaterial color="#546e7a" metalness={0.8} roughness={0.25} wireframe={wireframe} />
      </mesh>
      <mesh position={[0, yBase + baseH + tankH + 0.005, 0]} castShadow>
        <boxGeometry args={[tankW, 0.005, tankD]} />
        <meshStandardMaterial color="#607d8b" metalness={0.75} roughness={0.3} wireframe={wireframe} />
      </mesh>

      {/* === Porcelain Insulator === */}
      <group position={[0, yBase + baseH + tankH + 0.005 + insH / 2, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[insBodyR * 0.75, insBodyR, insH, 32]} />
          <meshPhysicalMaterial
            color="#e8d5c4" metalness={0.05} roughness={0.15}
            clearcoat={1.0} clearcoatRoughness={0.05} envMapIntensity={2.0}
            wireframe={wireframe}
          />
        </mesh>
        {[...Array(shedCount)].map((_, i) => {
          const progress = i / (shedCount - 1);
          const yPos = -insH * 0.35 + progress * insH * 0.7;
          const shedR = insShedR - progress * insShedR * 0.15;
          return (
            <mesh key={i} position={[0, yPos, 0]} castShadow>
              <torusGeometry args={[shedR, 0.008, 12, 32]} />
              <meshPhysicalMaterial color="#f5ebe0" metalness={0.05} roughness={0.1} clearcoat={1.0} wireframe={wireframe} />
            </mesh>
          );
        })}
        <mesh position={[0, -insH / 2, 0]} castShadow>
          <cylinderGeometry args={[insBodyR * 1.15, insBodyR * 1.15, 0.012, 32]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} wireframe={wireframe} />
        </mesh>
      </group>

      {/* === Top Head === */}
      <mesh position={[0, yBase + baseH + tankH + 0.005 + insH + topH * 0.2, 0]} castShadow>
        <cylinderGeometry args={[topHeadR * 0.85, topHeadR, topH * 0.4, 32]} />
        <meshPhysicalMaterial color="#94a3b8" metalness={0.9} roughness={0.15} envMapIntensity={2.0} clearcoat={0.8} wireframe={wireframe} />
      </mesh>

      {/* === Top Channel === */}
      <mesh position={[0, yBase + baseH + tankH + 0.005 + insH + topH * 0.5, 0]} castShadow>
        <boxGeometry args={[tankW * 0.7, topH * 0.22, tankD * 0.12]} />
        <meshStandardMaterial color="#37474f" metalness={0.7} roughness={0.35} wireframe={wireframe} />
      </mesh>

      {/* === Terminals (4 nos) === */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <group key={i} position={[sx * tankW * 0.2, yBase + baseH + tankH + 0.005 + insH + topH * 0.65, sz * tankD * 0.04]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.008, 0.008, topH * 0.25, 16]} />
            <meshStandardMaterial color="#b87333" metalness={0.95} roughness={0.15} wireframe={wireframe} />
          </mesh>
          <mesh position={[0, topH * 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.006, 6]} />
            <meshStandardMaterial color="#a0a0a0" metalness={0.9} roughness={0.2} wireframe={wireframe} />
          </mesh>
        </group>
      ))}

      {/* === Secondary Terminal Box === */}
      <mesh position={[tankW / 2 + 0.03, yBase + baseH + tankH * 0.6, 0]} castShadow>
        <boxGeometry args={[0.05, tankH * 0.15, tankD * 0.12]} />
        <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.35} wireframe={wireframe} />
      </mesh>

      {/* === Oil Level Indicator === */}
      <mesh position={[tankW / 2 + 0.008, yBase + baseH + tankH * 0.78, 0]}>
        <cylinderGeometry args={[0.006, 0.006, tankH * 0.08, 16]} />
        <meshPhysicalMaterial color="#fbbf24" metalness={0.3} roughness={0.1} transparent opacity={0.7} wireframe={wireframe} />
      </mesh>

      {/* === Name Plate === */}
      <mesh position={[tankW / 2 + 0.001, yBase + baseH + tankH * 0.35, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[tankD * 0.3, tankH * 0.12]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.3} wireframe={wireframe} />
      </mesh>
    </group>
  );
}


/* ================================================================== */
/*  Sub-models: Oil-Type PT                                            */
/* ================================================================== */

function OilTypePT({ dims, wireframe }) {
  const S = 0.001;
  const tankW = dims.tank_width * S;
  const tankD = dims.tank_depth * S;
  const tankH = dims.tank_height * S;
  const baseH = dims.base_height * S;
  const insH  = dims.insulator_height * S;
  const topH  = dims.top_section_height * S;

  const radius = Math.max(tankW, tankD) / 2;
  const insBodyR = radius * 0.35;
  const insShedR = radius * 0.45;

  const totalH = baseH + tankH + 0.005 + insH + topH;
  const yBase = -totalH / 2;

  return (
    <group>
      <mesh position={[0, yBase + baseH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius + 0.02, radius + 0.02, baseH, 48]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, yBase + baseH + tankH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.02, tankH, 48]} />
        <meshPhysicalMaterial
          color="#10b981" metalness={0.9} roughness={0.15}
          envMapIntensity={2.0} emissive="#10b981" emissiveIntensity={0.08}
          clearcoat={1.0} clearcoatRoughness={0.05} wireframe={wireframe}
        />
      </mesh>

      <mesh position={[0, yBase + baseH + tankH + 0.004, 0]} castShadow>
        <cylinderGeometry args={[radius + 0.012, radius + 0.012, 0.008, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} wireframe={wireframe} />
      </mesh>

      <group position={[0, yBase + baseH + tankH + 0.005 + insH / 2, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[insBodyR * 0.7, insBodyR, insH, 32]} />
          <meshPhysicalMaterial color="#e0e7ff" metalness={0.1} roughness={0.1} clearcoat={1.0} envMapIntensity={2.0} wireframe={wireframe} />
        </mesh>
        {[...Array(5)].map((_, i) => {
          const yPos = -insH * 0.3 + i * (insH * 0.6 / 4);
          const shedR = insShedR - i * (insShedR * 0.08);
          return (
            <mesh key={i} position={[0, yPos, 0]} castShadow>
              <torusGeometry args={[shedR, 0.007, 12, 32]} />
              <meshPhysicalMaterial color="#f1f5f9" metalness={0.1} roughness={0.1} clearcoat={1.0} wireframe={wireframe} />
            </mesh>
          );
        })}
      </group>

      <mesh position={[0, yBase + baseH + tankH + 0.005 + insH + 0.02, 0]} castShadow>
        <sphereGeometry args={[insBodyR * 0.6, 24, 24]} />
        <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={0.25} metalness={0.85} roughness={0.15} wireframe={wireframe} />
      </mesh>

      <mesh position={[-radius - 0.03, yBase + baseH + tankH * 0.4, 0]} castShadow>
        <boxGeometry args={[0.04, tankH * 0.12, tankD * 0.1]} />
        <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.35} wireframe={wireframe} />
      </mesh>
    </group>
  );
}


/* ================================================================== */
/*  Sub-models: Generic / fallback                                     */
/* ================================================================== */

function GenericModel({ dims, wireframe }) {
  const S = 0.001;
  const h = dims.total_height * S;
  const w = dims.tank_width * S;
  const d = dims.tank_depth * S;

  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshPhysicalMaterial color="#64748b" metalness={0.7} roughness={0.3} envMapIntensity={1.5} clearcoat={0.4} wireframe={wireframe} />
      </mesh>
      <mesh position={[0, -h / 2 - 0.02, 0]} receiveShadow>
        <boxGeometry args={[w * 1.2, 0.04, d * 1.2]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} wireframe={wireframe} />
      </mesh>
    </group>
  );
}


/* ================================================================== */
/*  Camera auto-fit                                                    */
/* ================================================================== */

function AutoFitCamera({ totalH }) {
  const { camera } = useThree();
  useEffect(() => {
    const dist = Math.max(totalH * 2.2, 1.8);
    camera.position.set(dist * 0.7, dist * 0.4, dist * 0.7);
    camera.updateProjectionMatrix();
  }, [totalH, camera]);
  return null;
}


/* ================================================================== */
/*  Main exported component                                            */
/* ================================================================== */

export default function ModelViewer({ modelUrl, cadData }) {
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const assembly = cadData?.assembly || {};
  const eqType = assembly.type || 'unknown';
  const drawingInfo = cadData?.drawing_info || {};

  const allDims = resolveDims(cadData);

  const S = 0.001;
  const totalModelH = (allDims.base_height + allDims.tank_height + allDims.insulator_height + allDims.top_section_height) * S;
  const groundY = -totalModelH / 2 - 0.01;

  const isTransformer = eqType === 'CT' || eqType === 'PT';

  if (!cadData && !modelUrl) {
    return (
      <div className="viewer-empty">
        <div className="viewer-empty-icon">📐</div>
        <h3>No Model Generated</h3>
        <p>Upload an engineering drawing to generate a 3D model</p>
      </div>
    );
  }

  if (!isTransformer && (!cadData?.components || cadData.components.length === 0)) {
    return (
      <div className="viewer-empty">
        <div className="viewer-empty-icon">⚠️</div>
        <h3>Not a Transformer Drawing</h3>
        <p>Please upload a CT or PT engineering drawing</p>
      </div>
    );
  }

  const typeLabel = eqType === 'CT' ? '⚡ Current Transformer'
    : eqType === 'PT' ? '🔌 Potential Transformer'
    : '🔧 Equipment';

  const btnStyle = {
    background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
    color: 'white', border: '1px solid rgba(255,255,255,0.2)',
    padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
    fontSize: 12, fontWeight: 600,
  };

  return (
    <div className="viewer-container" style={{ position: 'relative' }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2, 1.5, 2], fov: 45 }}
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 40%, #334155 100%)' }}
        gl={{
          antialias: true, alpha: false, preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <pointLight position={[-10, 5, -5]} intensity={0.7} color="#60a5fa" />
        <pointLight position={[10, -5, 5]} intensity={0.5} color="#f472b6" />
        <spotLight position={[0, 10, 0]} intensity={0.5} angle={0.6} penumbra={1} castShadow />

        <Suspense fallback={<Html center><div style={{ color: 'white' }}>Loading 3D Model...</div></Html>}>
          {eqType === 'CT' ? (
            <OilTypeCT dims={allDims} wireframe={wireframe} />
          ) : eqType === 'PT' ? (
            <OilTypePT dims={allDims} wireframe={wireframe} />
          ) : (
            <GenericModel dims={allDims} wireframe={wireframe} />
          )}
          <AutoFitCamera totalH={totalModelH} />
        </Suspense>

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, groundY, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <MeshReflectorMaterial
            blur={[300, 100]} resolution={512} mixBlur={1} mixStrength={0.5}
            roughness={1} depthScale={1.2} minDepthThreshold={0.4} maxDepthThreshold={1.4}
            color="#0f172a" metalness={0.8}
          />
        </mesh>

        <ContactShadows position={[0, groundY + 0.01, 0]} opacity={0.6} scale={15} blur={2.5} far={5} />

        <OrbitControls
          enablePan enableZoom enableRotate
          autoRotate={autoRotate} autoRotateSpeed={0.5}
          minDistance={0.5} maxDistance={8}
          minPolarAngle={Math.PI / 6} maxPolarAngle={Math.PI / 1.5}
        />

        <Suspense fallback={null}>
          <Environment preset="sunset" />
        </Suspense>
      </Canvas>

      {/* Info overlay */}
      <div style={{
        position: 'absolute', bottom: 16, left: 16,
        background: 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,41,59,0.92))',
        backdropFilter: 'blur(12px)', color: 'white', padding: '12px 16px', borderRadius: 12,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)',
        fontSize: 13, maxWidth: 280,
      }}>
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{typeLabel}</div>
        {drawingInfo.title && <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 8 }}>{drawingInfo.title}</div>}
        <div style={{ display: 'flex', gap: 8, fontSize: 11 }}>
          <span style={{ background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: 6 }}>🖱️ Drag</span>
          <span style={{ background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: 6 }}>🔍 Zoom</span>
          <span style={{ background: 'rgba(255,255,255,0.1)', padding: '3px 8px', borderRadius: 6 }}>⌨️ Pan</span>
        </div>
      </div>

      {/* Controls */}
      <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 8 }}>
        <button onClick={() => setWireframe(!wireframe)} style={btnStyle}>
          {wireframe ? '🔲 Solid' : '📐 Wireframe'}
        </button>
        <button onClick={() => setAutoRotate(!autoRotate)} style={btnStyle}>
          {autoRotate ? '⏸️ Pause' : '▶️ Rotate'}
        </button>
        <button onClick={() => {
          const canvas = document.querySelector('canvas');
          if (canvas) {
            const link = document.createElement('a');
            link.download = `transformer-${eqType}-${Date.now()}.png`;
            link.href = canvas.toDataURL();
            link.click();
          }
        }} style={btnStyle}>
          📸 Capture
        </button>
      </div>
    </div>
  );
}
