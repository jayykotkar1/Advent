import React, { useRef, useMemo, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Html, PerspectiveCamera, Float, MeshReflectorMaterial, Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';

// Oil Type Power Transformer 3D Model (sealed tank with oil cooling)
const OilTypePowerTransformerModel = ({ dimensions, explosionView = false, wireframeMode = false, modelColor = '#fbbf24' }) => {
    const groupRef = useRef();

    // Provide default values to prevent crashes
    const rating = dimensions?.rating || dimensions?.transformer_rating || 100;
    const primary_voltage = dimensions?.primary_voltage || 11000;
    const secondary_voltage = dimensions?.secondary_voltage || 415;

    console.log('PowerTransformerModel rendering with:', { rating, primary_voltage, secondary_voltage });

    // Scale model based on kVA rating
    const scale = Math.min(Math.max(rating / 100, 0.6), 3);
    const height = 1.8 * scale;
    const width = 1.2 * scale;
    const depth = 0.8 * scale;

    // Explosion offset
    const explosionOffset = explosionView ? 0.5 : 0;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
        }
    });

    return (
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.3}>
            <group ref={groupRef}>
                {/* Main Tank Body with metallic finish */}
                <mesh position={[0, 0, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width, height, depth]} />
                    <meshPhysicalMaterial
                        color={modelColor}
                        metalness={0.95}
                        roughness={0.1}
                        envMapIntensity={2.0}
                        emissive={modelColor}
                        emissiveIntensity={0.15}
                        clearcoat={1.0}
                        clearcoatRoughness={0.05}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Oil Conservator Tank on top */}
                <group position={[0, height / 2 + 0.25 + explosionOffset, 0]}>
                    <mesh castShadow>
                        <cylinderGeometry args={[0.25, 0.25, 0.5, 32]} />
                        <meshStandardMaterial
                            color="#718096"
                            metalness={0.85}
                            roughness={0.2}
                            wireframe={wireframeMode}
                        />
                    </mesh>
                    <mesh position={[0, 0.35, 0]}>
                        <sphereGeometry args={[0.15, 32, 32]} />
                        <meshStandardMaterial
                            color="#f59e0b"
                            emissive="#f59e0b"
                            emissiveIntensity={0.3}
                            wireframe={wireframeMode}
                        />
                    </mesh>
                </group>

                {/* Cooling Radiators */}
                {[-1, 1].map((side, idx) => (
                    <group key={idx} position={[side * (width / 2 + 0.15 + explosionOffset * side), 0, 0]}>
                        {[...Array(5)].map((_, i) => (
                            <mesh
                                key={i}
                                position={[0, (i - 2) * 0.3, 0]}
                                castShadow
                            >
                                <boxGeometry args={[0.08, 0.25, depth * 0.9]} />
                                <meshStandardMaterial
                                    color="#2d3748"
                                    metalness={0.7}
                                    roughness={0.3}
                                    wireframe={wireframeMode}
                                />
                            </mesh>
                        ))}
                    </group>
                ))}

                {/* High Voltage Bushings */}
                <group position={[0, height / 2 + explosionOffset, -depth / 2 - explosionOffset]}>
                    {[-0.3, 0, 0.3].map((x, idx) => (
                        <mesh key={idx} position={[x, 0.4, 0]} castShadow>
                            <cylinderGeometry args={[0.06, 0.08, 0.8, 16]} />
                            <meshStandardMaterial
                                color="#cbd5e0"
                                metalness={0.8}
                                roughness={0.1}
                                wireframe={wireframeMode}
                            />
                        </mesh>
                    ))}
                </group>

                {/* Low Voltage Bushings */}
                <group position={[0, height / 2 + explosionOffset, depth / 2 + explosionOffset]}>
                    {[-0.25, 0.25].map((x, idx) => (
                        <mesh key={idx} position={[x, 0.3, 0]} castShadow>
                            <cylinderGeometry args={[0.08, 0.1, 0.6, 16]} />
                            <meshStandardMaterial
                                color="#cbd5e0"
                                metalness={0.8}
                                roughness={0.1}
                            />
                        </mesh>
                    ))}
                </group>

                {/* Base Platform */}
                <mesh position={[0, -height / 2 - 0.08, 0]} receiveShadow>
                    <boxGeometry args={[width + 0.3, 0.15, depth + 0.3]} />
                    <meshStandardMaterial
                        color="#1a202c"
                        metalness={0.6}
                        roughness={0.4}
                    />
                </mesh>

                {/* Nameplate */}
                <mesh position={[width / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[0.4, 0.3]} />
                    <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.3} />
                </mesh>

                {/* Labels */}
                <Html position={[0, height / 2 + 0.9, -depth / 2]} center>
                    <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg">
                        HV: {primary_voltage}V
                    </div>
                </Html>
                <Html position={[0, height / 2 + 0.5, depth / 2]} center>
                    <div className="bg-gradient-to-r from-green-600 to-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg">
                        LV: {secondary_voltage}V
                    </div>
                </Html>
                <Html position={[width / 2 + 0.02, 0, 0]} center>
                    <div className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white px-2 py-1 rounded text-xs font-semibold">
                        {rating} kVA
                    </div>
                </Html>
            </group>
        </Float>
    );
};

// Dry Type Power Transformer 3D Model (open frame, cast resin coils, air cooled)
const DryTypePowerTransformerModel = ({ dimensions, explosionView = false, wireframeMode = false, modelColor = '#3b82f6' }) => {
    const groupRef = useRef();

    const rating = dimensions?.rating || dimensions?.transformer_rating || 100;
    const primary_voltage = dimensions?.primary_voltage || 11000;
    const secondary_voltage = dimensions?.secondary_voltage || 415;

    const scale = Math.min(Math.max(rating / 100, 0.6), 3);
    const height = 1.6 * scale;
    const width = 1.4 * scale;
    const depth = 0.9 * scale;
    const explosionOffset = explosionView ? 0.5 : 0;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
        }
    });

    // 3-phase coil positions
    const coilPositions = [-width * 0.32, 0, width * 0.32];
    const coilColors = ['#d97706', '#b45309', '#92400e']; // copper shades

    return (
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.3}>
            <group ref={groupRef}>
                {/* === OPEN FRAME / ENCLOSURE (ventilated sides) === */}
                {/* Back panel */}
                <mesh position={[0, 0, -depth / 2 - 0.02]} castShadow receiveShadow>
                    <boxGeometry args={[width + 0.3, height + 0.1, 0.04]} />
                    <meshStandardMaterial
                        color="#475569"
                        metalness={0.7}
                        roughness={0.3}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Side panels with ventilation slots */}
                {[-1, 1].map((side, sideIdx) => (
                    <group key={sideIdx} position={[side * (width / 2 + 0.14), 0, 0]}>
                        {/* Vertical frame rails */}
                        <mesh castShadow>
                            <boxGeometry args={[0.05, height + 0.1, depth]} />
                            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} wireframe={wireframeMode} />
                        </mesh>
                        {/* Ventilation louvers */}
                        {[...Array(8)].map((_, i) => (
                            <mesh key={i} position={[0, (i - 3.5) * (height / 8), 0]} castShadow>
                                <boxGeometry args={[0.04, 0.03, depth * 0.85]} />
                                <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.4} wireframe={wireframeMode} />
                            </mesh>
                        ))}
                    </group>
                ))}

                {/* Top ventilation grille */}
                <mesh position={[0, height / 2 + 0.05 + explosionOffset * 0.5, 0]} castShadow>
                    <boxGeometry args={[width + 0.3, 0.06, depth]} />
                    <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.35} wireframe={wireframeMode} />
                </mesh>
                {/* Grille slots on top */}
                {[...Array(6)].map((_, i) => (
                    <mesh key={i} position={[(i - 2.5) * (width / 6), height / 2 + 0.09 + explosionOffset * 0.5, 0]}>
                        <boxGeometry args={[0.02, 0.03, depth * 0.7]} />
                        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} wireframe={wireframeMode} />
                    </mesh>
                ))}

                {/* === THREE-PHASE CAST RESIN COILS === */}
                {coilPositions.map((x, idx) => (
                    <group key={idx} position={[x, 0, explosionOffset * (idx - 1) * 0.3]}>
                        {/* HV Winding (outer, cast resin — blue/gray) */}
                        <mesh castShadow receiveShadow>
                            <cylinderGeometry args={[0.22 * scale, 0.22 * scale, height * 0.7, 32]} />
                            <meshPhysicalMaterial
                                color={modelColor}
                                metalness={0.1}
                                roughness={0.15}
                                envMapIntensity={2.5}
                                transmission={0.95}
                                transparent={true}
                                thickness={0.8}
                                ior={1.5}
                                clearcoat={1.0}
                                wireframe={wireframeMode}
                            />
                        </mesh>

                        {/* LV Winding (inner, copper visible) */}
                        <mesh castShadow>
                            <cylinderGeometry args={[0.14 * scale, 0.14 * scale, height * 0.65, 32]} />
                            <meshStandardMaterial
                                color={coilColors[idx]}
                                metalness={0.85}
                                roughness={0.15}
                                emissive={coilColors[idx]}
                                emissiveIntensity={0.08}
                                wireframe={wireframeMode}
                            />
                        </mesh>

                        {/* Core limb (innermost) */}
                        <mesh>
                            <cylinderGeometry args={[0.08 * scale, 0.08 * scale, height * 0.75, 16]} />
                            <meshStandardMaterial
                                color="#1e293b"
                                metalness={0.9}
                                roughness={0.1}
                                wireframe={wireframeMode}
                            />
                        </mesh>

                        {/* Air duct rings (between windings) */}
                        {[-0.25, 0, 0.25].map((y, rIdx) => (
                            <mesh key={rIdx} position={[0, y * height, 0]}>
                                <torusGeometry args={[0.18 * scale, 0.008, 8, 32]} />
                                <meshStandardMaterial color="#e2e8f0" metalness={0.4} roughness={0.5} wireframe={wireframeMode} />
                            </mesh>
                        ))}

                        {/* Phase label */}
                        <Html position={[0, height * 0.42, 0.25]} center>
                            <div className="bg-gradient-to-r from-amber-500 to-yellow-600 text-white px-2 py-0.5 rounded text-xs font-bold shadow">
                                {['R', 'Y', 'B'][idx]}
                            </div>
                        </Html>
                    </group>
                ))}

                {/* === CORE YOKES (top and bottom horizontal) === */}
                {[-1, 1].map((side, idx) => (
                    <mesh key={idx} position={[0, side * (height * 0.38), 0]} castShadow>
                        <boxGeometry args={[width * 0.85, 0.12 * scale, 0.18 * scale]} />
                        <meshStandardMaterial
                            color="#0f172a"
                            metalness={0.85}
                            roughness={0.15}
                            wireframe={wireframeMode}
                        />
                    </mesh>
                ))}

                {/* === TERMINAL BOX on top === */}
                <group position={[0, height / 2 + 0.2 + explosionOffset, 0]}>
                    <mesh castShadow>
                        <boxGeometry args={[width * 0.5, 0.18, depth * 0.4]} />
                        <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} wireframe={wireframeMode} />
                    </mesh>
                    {/* Terminal studs */}
                    {[-0.2, 0, 0.2].map((x, idx) => (
                        <mesh key={idx} position={[x * scale, 0.12, 0]} castShadow>
                            <cylinderGeometry args={[0.025, 0.025, 0.15, 12]} />
                            <meshStandardMaterial
                                color="#dc2626"
                                metalness={0.8}
                                roughness={0.2}
                                emissive="#dc2626"
                                emissiveIntensity={0.2}
                                wireframe={wireframeMode}
                            />
                        </mesh>
                    ))}
                </group>

                {/* === LV TERMINAL BOX (bottom front) === */}
                <group position={[0, -height / 2 + 0.1, depth / 2 + 0.12 + explosionOffset * 0.5]}>
                    <mesh castShadow>
                        <boxGeometry args={[width * 0.4, 0.15, 0.12]} />
                        <meshStandardMaterial color="#64748b" metalness={0.65} roughness={0.35} wireframe={wireframeMode} />
                    </mesh>
                    {[-0.15, 0, 0.15].map((x, idx) => (
                        <mesh key={idx} position={[x * scale, 0, 0.07]}>
                            <cylinderGeometry args={[0.02, 0.02, 0.08, 12]} />
                            <meshStandardMaterial color="#22c55e" metalness={0.8} roughness={0.2} wireframe={wireframeMode} />
                        </mesh>
                    ))}
                </group>

                {/* === BASE CHANNEL FRAME === */}
                <group position={[0, -height / 2 - 0.12, 0]}>
                    {/* Main base plate */}
                    <mesh receiveShadow>
                        <boxGeometry args={[width + 0.4, 0.1, depth + 0.3]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} wireframe={wireframeMode} />
                    </mesh>
                    {/* Channel rails */}
                    {[-1, 1].map((side, idx) => (
                        <mesh key={idx} position={[0, -0.08, side * (depth / 2 + 0.05)]}>
                            <boxGeometry args={[width + 0.4, 0.08, 0.08]} />
                            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} wireframe={wireframeMode} />
                        </mesh>
                    ))}
                    {/* Wheels */}
                    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], idx) => (
                        <mesh key={idx} position={[sx * (width / 2 + 0.1), -0.15, sz * (depth / 2 + 0.05)]} rotation={[0, 0, Math.PI / 2]}>
                            <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
                            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} wireframe={wireframeMode} />
                        </mesh>
                    ))}
                </group>

                {/* === "DRY TYPE" NAMEPLATE === */}
                <mesh position={[width / 2 + 0.15, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[0.5, 0.25]} />
                    <meshStandardMaterial color="#1e40af" metalness={0.6} roughness={0.3} />
                </mesh>

                {/* === LABELS === */}
                <Html position={[0, height / 2 + 0.55, 0]} center>
                    <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl border border-blue-400">
                        DRY TYPE — {rating} kVA
                    </div>
                </Html>
                <Html position={[0, height / 2 + 0.35 + explosionOffset, -depth / 2 - 0.15]} center>
                    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        HV: {primary_voltage}V
                    </div>
                </Html>
                <Html position={[0, -height / 2 + 0.2, depth / 2 + 0.25 + explosionOffset * 0.5]} center>
                    <div className="bg-gradient-to-r from-green-600 to-green-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        LV: {secondary_voltage}V
                    </div>
                </Html>
                <Html position={[width / 2 + 0.16, 0, 0]} center>
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-2 py-0.5 rounded text-xs font-semibold">
                        Cast Resin
                    </div>
                </Html>

                {/* Air flow indicators */}
                <Sparkles
                    count={25}
                    scale={[width + 0.5, height + 0.5, depth + 0.5]}
                    size={1.5}
                    speed={0.5}
                    color="#93c5fd"
                    opacity={0.6}
                />
            </group>
        </Float>
    );
};

// Dry Type CT Model (Indoor Cast Resin Toroidal Core)
const DryTypeCTModel = ({ dimensions, modelColor = '#3b82f6', wireframeMode = false }) => {
    const groupRef = useRef();

    const primary_current = dimensions?.primary_current || 600;
    const secondary_current = dimensions?.secondary_current || 5;

    const scale = Math.min(Math.max(primary_current / 500, 0.8), 2);
    const ringRadius = 0.4 * scale;
    const ringThickness = 0.1 * scale;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = state.clock.elapsedTime * 0.3;
        }
    });

    return (
        <Float speed={2} rotationIntensity={0.3} floatIntensity={0.2}>
            <group ref={groupRef} scale={scale}>
                {/* Core - Toroidal shape with Cast Resin Material */}
                <mesh position={[0, 0, 0]} castShadow receiveShadow>
                    <torusGeometry args={[ringRadius, ringThickness, 24, 48]} />
                    <meshPhysicalMaterial
                        color={modelColor}
                        metalness={0.1}
                        roughness={0.15}
                        envMapIntensity={2.5}
                        transmission={0.95}
                        transparent={true}
                        thickness={0.8}
                        ior={1.5}
                        clearcoat={1.0}
                        emissive="#2563eb"
                        emissiveIntensity={0.1}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Primary Winding - Copper coils */}
                <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[ringRadius + 0.03, ringRadius + 0.03, 0.2, 48]} />
                    <meshStandardMaterial
                        color="#d97706"
                        metalness={0.95}
                        roughness={0.05}
                        emissive="#d97706"
                        emissiveIntensity={0.1}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Secondary Winding visualization */}
                <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[ringRadius - 0.05, ringRadius - 0.05, 0.15, 48]} />
                    <meshStandardMaterial
                        color="#b45309"
                        metalness={0.9}
                        roughness={0.1}
                        transparent
                        opacity={0.8}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Terminal connections */}
                {[0, Math.PI].map((angle, idx) => (
                    <group key={idx} rotation={[0, angle, 0]}>
                        <mesh position={[ringRadius + 0.15, 0, 0]} castShadow>
                            <cylinderGeometry args={[0.04, 0.05, 0.25, 16]} />
                            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.15} />
                        </mesh>
                        <mesh position={[ringRadius + 0.25, 0, 0]}>
                            <sphereGeometry args={[0.05, 16, 16]} />
                            <meshStandardMaterial color={idx === 0 ? "#ef4444" : "#22c55e"} emissive={idx === 0 ? "#ef4444" : "#22c55e"} emissiveIntensity={0.5} />
                        </mesh>
                    </group>
                ))}

                {/* Magnetic field visualization */}
                <Sparkles count={30} scale={ringRadius * 3} size={2} speed={0.3} color="#60a5fa" />

                {/* Labels */}
                <Html position={[0, ringRadius + 0.4, 0]} center>
                    <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl border border-blue-400">
                        DRY TYPE CT
                    </div>
                </Html>
                <Html position={[ringRadius + 0.35, 0, 0]} center>
                    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        Pri: {primary_current}A
                    </div>
                </Html>
                <Html position={[-ringRadius - 0.35, 0, 0]} center>
                    <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-2 py-1 rounded text-xs font-semibold shadow border border-green-400">
                        Sec: {secondary_current}A
                    </div>
                </Html>
            </group>
        </Float>
    );
};

// Oil Type CT Model (Outdoor Live/Dead Tank with Porcelain)
const OilTypeCTModel = ({ dimensions, modelColor = '#cbd5e1', wireframeMode = false }) => {
    const groupRef = useRef();

    const primary_current = dimensions?.primary_current || 600;
    const secondary_current = dimensions?.secondary_current || 5;

    const scale = Math.min(Math.max(primary_current / 500, 0.8), 2.5);
    const height = 1.6 * scale;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = state.clock.elapsedTime * 0.25;
        }
    });

    return (
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.25}>
            <group ref={groupRef} scale={scale}>
                {/* Base Tank (Dead Tank Style) */}
                <mesh position={[0, -height / 2, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.3, 0.3, 0.4, 32]} />
                    <meshPhysicalMaterial
                        color="#64748b"
                        metalness={0.8}
                        roughness={0.2}
                        envMapIntensity={1.5}
                        clearcoat={0.5}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Base Plate */}
                <mesh position={[0, -height / 2 - 0.2, 0]} receiveShadow>
                    <boxGeometry args={[0.8, 0.05, 0.8]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
                </mesh>

                {/* Porcelain Insulator Column */}
                <group position={[0, -0.1, 0]}>
                    <mesh castShadow>
                        <cylinderGeometry args={[0.15, 0.18, height * 0.6, 24]} />
                        <meshPhysicalMaterial color="#e2e8f0" metalness={0.1} roughness={0.15} clearcoat={1.0} wireframe={wireframeMode} />
                    </mesh>
                    {/* Insulator Sheds (the ribbed porcelain) */}
                    {[...Array(6)].map((_, i) => (
                        <mesh key={i} position={[0, (i - 2.5) * 0.15, 0]} castShadow>
                            <torusGeometry args={[0.18, 0.04, 16, 32]} />
                            <meshPhysicalMaterial color="#f1f5f9" metalness={0.1} roughness={0.1} clearcoat={1.0} wireframe={wireframeMode} />
                        </mesh>
                    ))}
                </group>

                {/* Top Expansion Chamber (Live Tank head) */}
                <mesh position={[0, height / 2 - 0.2, 0]} castShadow>
                    <cylinderGeometry args={[0.25, 0.25, 0.3, 32]} />
                    <meshPhysicalMaterial
                        color="#94a3b8"
                        metalness={0.9}
                        roughness={0.15}
                        envMapIntensity={2.0}
                        clearcoat={0.8}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* High Voltage Primary Terminals */}
                <mesh position={[0, height / 2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.04, 0.04, 0.8, 16]} />
                    <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} wireframe={wireframeMode} />
                </mesh>

                {/* Terminal Connectors */}
                {[-0.4, 0.4].map((x, idx) => (
                    <mesh key={idx} position={[x, height / 2, 0]}>
                        <boxGeometry args={[0.06, 0.08, 0.06]} />
                        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
                    </mesh>
                ))}

                {/* Oil Level Indicator Glass */}
                <mesh position={[0, height / 2 - 0.2, 0.26]}>
                    <cylinderGeometry args={[0.05, 0.05, 0.01, 16]} rotation={[Math.PI / 2, 0, 0]} />
                    <meshPhysicalMaterial color="#000000" metalness={0.9} roughness={0.05} />
                </mesh>
                <mesh position={[0, height / 2 - 0.2, 0.265]}>
                    <cylinderGeometry args={[0.04, 0.04, 0.01, 16]} rotation={[Math.PI / 2, 0, 0]} />
                    <meshPhysicalMaterial color="#fbbf24" metalness={0.2} roughness={0.1} transparent opacity={0.6} />
                </mesh>

                {/* Secondary Terminal Box (bottom) */}
                <mesh position={[0.2, -height / 2, 0.25]} castShadow>
                    <boxGeometry args={[0.15, 0.15, 0.1]} />
                    <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
                </mesh>

                {/* Labels */}
                <Html position={[0, height / 2 + 0.3, 0]} center>
                    <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl border border-blue-400">
                        OIL TYPE CT
                    </div>
                </Html>
                <Html position={[0.5, height / 2, 0]} center>
                    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        Pri: {primary_current}A
                    </div>
                </Html>
                <Html position={[0.3, -height / 2, 0.3]} center>
                    <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-2 py-1 rounded text-xs font-semibold shadow border border-green-400">
                        Sec: {secondary_current}A
                    </div>
                </Html>
            </group>
        </Float>
    );
};

// Oil Type PT Model (Heavy Tank with Porcelain Bushings)
const OilTypePTModel = ({ dimensions, wireframeMode = false, modelColor = '#10b981' }) => {
    const groupRef = useRef();

    const primary_voltage = dimensions?.primary_voltage || 11000;
    const secondary_voltage = dimensions?.secondary_voltage || 110;

    const scale = Math.min(Math.max(primary_voltage / 5000, 0.8), 2.5);
    const height = 1.5 * scale;
    const radius = 0.45 * scale;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = state.clock.elapsedTime * 0.25;
        }
    });

    return (
        <Float speed={1.8} rotationIntensity={0.25} floatIntensity={0.25}>
            <group ref={groupRef} scale={scale}>
                {/* Main tank/body with enhanced metallic finish */}
                <mesh position={[0, 0, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[radius, radius * 1.05, height, 48]} />
                    <meshPhysicalMaterial
                        color={modelColor}
                        metalness={0.9}
                        roughness={0.15}
                        envMapIntensity={2.0}
                        emissive={modelColor}
                        emissiveIntensity={0.1}
                        clearcoat={1.0}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Oil level indicator */}
                <mesh position={[radius + 0.02, height * 0.3, 0]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.3, 16]} />
                    <meshPhysicalMaterial color="#fbbf24" metalness={0.7} roughness={0.3} transparent opacity={0.8} />
                </mesh>

                {/* Top mounting plate */}
                <mesh position={[0, height / 2 + 0.05, 0]} castShadow>
                    <cylinderGeometry args={[radius + 0.08, radius + 0.08, 0.1, 48]} />
                    <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
                </mesh>

                {/* High Voltage Bushings with porcelain insulators */}
                {[0, 0.25].map((offset, idx) => (
                    <group key={idx} position={[offset, height / 2 + 0.15, 0]}>
                        {/* Porcelain insulator segments */}
                        {[0, 0.15, 0.3].map((y, segIdx) => (
                            <mesh key={segIdx} position={[0, y, 0]} castShadow>
                                <cylinderGeometry args={[0.09 - segIdx * 0.01, 0.11 - segIdx * 0.01, 0.1, 24]} />
                                <meshPhysicalMaterial color="#e0e7ff" metalness={0.1} roughness={0.1} clearcoat={1.0} />
                            </mesh>
                        ))}
                        {/* Terminal cap */}
                        <mesh position={[0, 0.45, 0]}>
                            <sphereGeometry args={[0.08, 24, 24]} />
                            <meshStandardMaterial color={idx === 0 ? "#dc2626" : "#16a34a"} emissive={idx === 0 ? "#dc2626" : "#16a34a"} emissiveIntensity={0.3} metalness={0.8} roughness={0.2} />
                        </mesh>
                    </group>
                ))}

                {/* Base with mounting bolts */}
                <group position={[0, -height / 2 - 0.15, 0]}>
                    <mesh receiveShadow>
                        <cylinderGeometry args={[radius + 0.15, radius + 0.15, 0.15, 48]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
                    </mesh>
                </group>

                {/* Labels */}
                <Html position={[0, height / 2 + 0.8, 0]} center>
                    <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl border border-blue-400">
                        OIL TYPE PT
                    </div>
                </Html>
                <Html position={[-0.2, height / 2 + 0.6, 0]} center>
                    <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        Pri: {primary_voltage}V
                    </div>
                </Html>
                <Html position={[0.45, height / 2 + 0.6, 0]} center>
                    <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-2 py-1 rounded text-xs font-semibold shadow border border-green-400">
                        Sec: {secondary_voltage}V
                    </div>
                </Html>
            </group>
        </Float>
    );
};

// Dry Type PT Model (Indoor Cast Resin Block)
const DryTypePTModel = ({ dimensions, wireframeMode = false }) => {
    const groupRef = useRef();

    const primary_voltage = dimensions?.primary_voltage || 11000;
    const secondary_voltage = dimensions?.secondary_voltage || 110;

    const scale = Math.min(Math.max(primary_voltage / 5000, 0.8), 2.5);
    const height = 1.3 * scale;
    const width = 0.8 * scale;

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = state.clock.elapsedTime * 0.25;
        }
    });

    return (
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.2}>
            <group ref={groupRef} scale={scale}>
                {/* Cast Resin Epoxy Block (Rectangular/Blocky) */}
                <mesh position={[0, 0, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width, height, width * 0.8]} />
                    <meshPhysicalMaterial
                        color="#a21caf"
                        metalness={0.1}
                        roughness={0.15}
                        transmission={0.9}
                        transparent={true}
                        thickness={0.8}
                        ior={1.6}
                        clearcoat={1.0}
                        emissive="#86198f"
                        emissiveIntensity={0.1}
                        wireframe={wireframeMode}
                    />
                </mesh>

                {/* Internal Coils (Visible through resin) */}
                <mesh position={[0, 0, 0]}>
                    <cylinderGeometry args={[width * 0.2, width * 0.2, height * 0.8, 32]} />
                    <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.2} wireframe={wireframeMode} />
                </mesh>

                {/* High Voltage Terminals (Top) */}
                {[-0.2, 0.2].map((x, idx) => (
                    <mesh key={idx} position={[x, height / 2 + 0.1, 0]} castShadow>
                        <cylinderGeometry args={[0.03, 0.03, 0.2, 16]} />
                        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
                    </mesh>
                ))}

                {/* Secondary Terminals (Front Block) */}
                <group position={[0, -height / 4, width * 0.4]}>
                    <mesh castShadow>
                        <boxGeometry args={[width * 0.6, 0.2, 0.1]} />
                        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
                    </mesh>
                    {[-0.1, 0.1].map((x, idx) => (
                        <mesh key={idx} position={[x, 0, 0.08]}>
                            <cylinderGeometry args={[0.02, 0.02, 0.08, 16]} rotation={[Math.PI / 2, 0, 0]} />
                            <meshStandardMaterial color={idx === 0 ? "#10b981" : "#0f172a"} metalness={0.8} roughness={0.2} />
                        </mesh>
                    ))}
                </group>

                {/* Base Plate */}
                <mesh position={[0, -height / 2 - 0.05, 0]} receiveShadow>
                    <boxGeometry args={[width * 1.2, 0.1, width * 1.0]} />
                    <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
                </mesh>

                {/* Labels */}
                <Html position={[0, height / 2 + 0.4, 0]} center>
                    <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl border border-blue-400">
                        DRY TYPE PT
                    </div>
                </Html>
                <Html position={[0, height / 2 + 0.2, 0]} center>
                    <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white px-2 py-1 rounded text-xs font-semibold shadow">
                        Pri: {primary_voltage}V
                    </div>
                </Html>
                <Html position={[0, -height / 4 + 0.25, width * 0.4]} center>
                    <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-2 py-1 rounded text-xs font-semibold shadow border border-green-400">
                        Sec: {secondary_voltage}V
                    </div>
                </Html>
            </group>
        </Float>
    );
};

// Main 3D Model Component
const TransformerModel = ({
    type,
    dimensions,
    lightingMode = 'sunset',
    showParticles = true,
    explosionView = false,
    wireframeMode = false,
    cameraView = 'default',
    modelColor = '#fbbf24',
    materialType = 'metallic',
    animationSpeed = 1,
    showGrid = false,
    showAxes = false,
    xrayMode = false,
    backgroundPattern = 'gradient',
    showMeasurements = false,
    coolingType = 'oil'
}) => {
    const [autoRotate, setAutoRotate] = useState(true);
    const [error, setError] = useState(null);
    const [showStats, setShowStats] = useState(false);
    const [fps, setFps] = useState(60);

    // Log props for debugging
    console.log('TransformerModel received:', { type, dimensions, lightingMode, showParticles });

    // Camera positions based on view
    const cameraPositions = {
        default: [4, 3, 4],
        top: [0, 8, 0],
        front: [0, 3, 8],
        side: [8, 3, 0],
        closeup: [2, 2, 2]
    };

    // Background patterns
    const backgrounds = {
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
        solid: '#1a1a2e',
        light: '#f0f0f0',
        dots: 'radial-gradient(circle, #667eea 1px, transparent 1px)',
        grid: 'repeating-linear-gradient(0deg, #667eea33 0px, #667eea33 1px, transparent 1px, transparent 20px), repeating-linear-gradient(90deg, #667eea33 0px, #667eea33 1px, transparent 1px, transparent 20px)'
    };

    // Material properties
    const getMaterialProps = () => {
        switch (materialType) {
            case 'glass':
                return { metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.6 };
            case 'plastic':
                return { metalness: 0.3, roughness: 0.7, transparent: false, opacity: 1 };
            case 'matte':
                return { metalness: 0, roughness: 1, transparent: false, opacity: 1 };
            case 'chrome':
                return { metalness: 1, roughness: 0, transparent: false, opacity: 1 };
            default: // metallic
                return { metalness: 0.9, roughness: 0.15, transparent: false, opacity: 1 };
        }
    };

    // Check WebGL support
    React.useEffect(() => {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) {
            console.error('WebGL not supported!');
            setError(new Error('WebGL is not supported in your browser. Please use a modern browser like Chrome, Firefox, or Edge.'));
        } else {
            console.log('WebGL is supported ');
        }
    }, []);

    if (error) {
        return (
            <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl bg-red-50 flex items-center justify-center" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
                <div className="text-center p-4 sm:p-8 max-w-md mx-auto">
                    <p className="text-red-600 font-semibold mb-2 text-base sm:text-lg">️ 3D Visualization Error</p>
                    <p className="text-xs sm:text-sm text-gray-600 mb-4">{error.message}</p>
                    <div className="text-xs text-gray-500 bg-gray-100 p-2 sm:p-3 rounded">
                        <p className="font-medium mb-2">Troubleshooting Tips:</p>
                        <ul className="text-left space-y-1">
                            <li>• Enable hardware acceleration in your browser settings</li>
                            <li>• Update your graphics drivers</li>
                            <li>• Try a different browser (Chrome/Firefox recommended)</li>
                            <li>• Disable browser extensions that may block WebGL</li>
                        </ul>
                    </div>
                </div>
            </div>
        );
    }

    try {
        return (
            <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
                <Suspense fallback={
                    <div className="flex items-center justify-center h-full bg-gradient-to-br from-gray-100 to-gray-200">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                            <p className="text-sm sm:text-base text-gray-600">Loading 3D Model...</p>
                        </div>
                    </div>
                }>
                    <Canvas
                        shadows
                        dpr={[1, 2]}
                        camera={{ position: cameraPositions[cameraView] || cameraPositions.default, fov: 45 }}
                        style={{
                            background: backgrounds[backgroundPattern] || backgrounds.gradient,
                        }}
                        onCreated={() => console.log('Canvas created successfully')}
                        onError={(error) => {
                            console.error('Canvas error:', error);
                            setError(error);
                        }}
                        gl={{
                            antialias: true,
                            alpha: false,
                            preserveDrawingBuffer: true
                        }}
                        onPointerMissed={() => console.log('Clicked background')}
                    >
                        {/* Enhanced Lighting Setup */}
                        <ambientLight intensity={xrayMode ? 0.8 : 0.4} />
                        <directionalLight
                            position={[10, 10, 5]}
                            intensity={xrayMode ? 0.5 : 1.2}
                            castShadow
                            shadow-mapSize-width={2048}
                            shadow-mapSize-height={2048}
                        />
                        <pointLight position={[-10, 5, -5]} intensity={0.8} color="#60a5fa" />
                        <pointLight position={[10, -5, 5]} intensity={0.6} color="#f472b6" />
                        <spotLight
                            position={[0, 10, 0]}
                            intensity={0.5}
                            angle={0.6}
                            penumbra={1}
                            castShadow
                        />

                        {/* Grid Helper */}
                        {showGrid && (
                            <gridHelper args={[20, 20, '#667eea', '#aaaaaa']} position={[0, -2.4, 0]} />
                        )}

                        {/* Axes Helper */}
                        {showAxes && (
                            <axesHelper args={[5]} position={[0, 0, 0]} />
                        )}

                        {/* Model Selection */}
                        <Suspense fallback={null}>
                            {type === 'CT' ? (
                                coolingType === 'dry' ? (
                                    <DryTypeCTModel
                                        dimensions={dimensions}
                                        wireframeMode={wireframeMode}
                                        modelColor={modelColor}
                                    />
                                ) : (
                                    <OilTypeCTModel
                                        dimensions={dimensions}
                                        wireframeMode={wireframeMode}
                                        modelColor={modelColor}
                                    />
                                )
                            ) : type === 'PT' ? (
                                coolingType === 'dry' ? (
                                    <DryTypePTModel
                                        dimensions={dimensions}
                                        wireframeMode={wireframeMode}
                                        modelColor={modelColor}
                                    />
                                ) : (
                                    <OilTypePTModel
                                        dimensions={dimensions}
                                        wireframeMode={wireframeMode}
                                        modelColor={modelColor}
                                    />
                                )
                            ) : coolingType === 'dry' ? (
                                <DryTypePowerTransformerModel
                                    dimensions={dimensions}
                                    explosionView={explosionView}
                                    wireframeMode={wireframeMode}
                                    modelColor={modelColor}
                                    materialProps={getMaterialProps()}
                                    xrayMode={xrayMode}
                                    animationSpeed={animationSpeed}
                                    showMeasurements={showMeasurements}
                                />
                            ) : (
                                <OilTypePowerTransformerModel
                                    dimensions={dimensions}
                                    explosionView={explosionView}
                                    wireframeMode={wireframeMode}
                                    modelColor={modelColor}
                                    materialProps={getMaterialProps()}
                                    xrayMode={xrayMode}
                                    animationSpeed={animationSpeed}
                                    showMeasurements={showMeasurements}
                                />
                            )}
                        </Suspense>

                        {/* Particles */}
                        {showParticles && (
                            <Sparkles
                                count={50}
                                scale={8}
                                size={3}
                                speed={0.4 * animationSpeed}
                                color={modelColor}
                                opacity={xrayMode ? 0.3 : 1}
                            />
                        )}

                        {/* Enhanced Ground with Reflections */}
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]} receiveShadow>
                            <planeGeometry args={[20, 20]} />
                            <MeshReflectorMaterial
                                blur={[300, 100]}
                                resolution={512}
                                mixBlur={1}
                                mixStrength={wireframeMode || xrayMode ? 0.2 : 0.5}
                                roughness={1}
                                depthScale={1.2}
                                minDepthThreshold={0.4}
                                maxDepthThreshold={1.4}
                                color="#1a1a2e"
                                metalness={0.8}
                            />
                        </mesh>

                        {/* Soft Contact Shadows */}
                        <ContactShadows
                            position={[0, -2.4, 0]}
                            opacity={0.6}
                            scale={15}
                            blur={2.5}
                            far={5}
                        />

                        {/* Interactive Controls */}
                        <OrbitControls
                            enablePan={true}
                            enableZoom={true}
                            enableRotate={true}
                            autoRotate={autoRotate && animationSpeed > 0}
                            autoRotateSpeed={0.5 * animationSpeed}
                            minDistance={3}
                            maxDistance={12}
                            minPolarAngle={Math.PI / 6}
                            maxPolarAngle={Math.PI / 1.5}
                        />

                        {/* Studio Environment for Realistic Reflections */}
                        <Suspense fallback={null}>
                            <Environment preset={lightingMode} />
                        </Suspense>
                    </Canvas>
                </Suspense>

                {/* Enhanced Info Overlay */}
                <div className="absolute bottom-3 sm:bottom-6 left-3 sm:left-6 bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-md text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl shadow-2xl border border-white/10 max-w-xs sm:max-w-none">
                    <p className="font-bold text-sm sm:text-lg mb-1">
                        {type === 'CT' ? ' Current Transformer' : type === 'PT' ? ' Potential Transformer' : coolingType === 'dry' ? ' Dry Type Transformer' : '️ Oil Type Transformer'}
                    </p>
                    <p className="text-xs text-gray-300 mb-2 hidden sm:block">
                        Interactive 3D Visualization
                    </p>
                    <div className="flex flex-wrap gap-1 sm:gap-2 text-xs">
                        <span className="bg-white/10 px-2 py-1 rounded">️ Drag</span>
                        <span className="bg-white/10 px-2 py-1 rounded"> Zoom</span>
                        <span className="bg-white/10 px-2 py-1 rounded hidden sm:inline">⌨️ Pan</span>
                    </div>
                    {showStats && (
                        <div className="mt-2 pt-2 border-t border-white/20 text-xs space-y-1">
                            <div> Environment: {lightingMode}</div>
                            <div> Camera: {cameraView}</div>
                            <div> Particles: {showParticles ? 'On' : 'Off'}</div>
                            <div> Material: {materialType}</div>
                            <div> Speed: {animationSpeed}x</div>
                            <div>️ Background: {backgroundPattern}</div>
                        </div>
                    )}
                </div>

                {/* Control Buttons */}
                <div className="absolute top-3 sm:top-6 right-3 sm:right-6 flex gap-2 flex-wrap justify-end max-w-md">
                    <button
                        onClick={() => setShowStats(!showStats)}
                        className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
                        title="Toggle Stats"
                    >
                        <span className="hidden sm:inline"> {showStats ? 'Hide' : 'Stats'}</span>
                        <span className="sm:hidden"></span>
                    </button>
                    <button
                        onClick={() => {
                            const canvas = document.querySelector('canvas');
                            if (canvas) {
                                const link = document.createElement('a');
                                link.download = `transformer-${type}-${Date.now()}.png`;
                                link.href = canvas.toDataURL();
                                link.click();
                                alert('Screenshot saved! ');
                            }
                        }}
                        className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
                        title="Take Screenshot"
                    >
                        <span className="hidden sm:inline"> Capture</span>
                        <span className="sm:hidden"></span>
                    </button>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
                        title="Reset All Settings"
                    >
                        <span className="hidden sm:inline"> Reset</span>
                        <span className="sm:hidden"></span>
                    </button>
                    <button
                        onClick={() => setAutoRotate(!autoRotate)}
                        className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
                        title={autoRotate ? 'Pause Rotation' : 'Start Rotation'}
                    >
                        <span className="hidden sm:inline">{autoRotate ? '⏸️ Pause' : '▶️ Rotate'}</span>
                        <span className="sm:hidden">{autoRotate ? '⏸️' : '▶️'}</span>
                    </button>
                </div>
            </div>
        );
    } catch (err) {
        console.error('TransformerModel render error:', err);
        return (
            <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl bg-yellow-50 flex items-center justify-center" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
                <div className="text-center p-4 sm:p-8">
                    <p className="text-yellow-600 font-semibold text-sm sm:text-base mb-2">Unable to render 3D model</p>
                    <p className="text-xs sm:text-sm text-gray-600">{err.message}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 active:bg-yellow-700 text-sm touch-manipulation"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }
};

export default TransformerModel;