import React, { useMemo } from 'react';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const Base = ({ width, depth, thickness, color = '#4b5563', wireframeMode = false }) => (
    <mesh position={[0, -thickness / 2, 0]} receiveShadow>
        <boxGeometry args={[width, thickness, depth]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.55} wireframe={wireframeMode} />
    </mesh>
);

const Tank = ({ shape, width, height, depth, color, wireframeMode, xrayMode }) => {
    const material = {
        color,
        metalness: 0.85,
        roughness: 0.25,
        transparent: xrayMode,
        opacity: xrayMode ? 0.45 : 1,
        wireframe: wireframeMode,
    };

    if (shape === 'cylindrical') {
        return (
            <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[width * 0.38, width * 0.42, height, 48]} />
                <meshPhysicalMaterial {...material} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
        );
    }

    return (
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, height, depth]} />
            <meshPhysicalMaterial {...material} clearcoat={0.8} clearcoatRoughness={0.15} />
        </mesh>
    );
};

const Insulator = ({ position, wireframeMode = false }) => (
    <group position={position}>
        <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.09, 0.18, 18]} />
            <meshStandardMaterial color="#d1d5db" metalness={0.35} roughness={0.35} wireframe={wireframeMode} />
        </mesh>
        <mesh position={[0, 0.12, 0]} castShadow>
            <sphereGeometry args={[0.065, 16, 16]} />
            <meshStandardMaterial color="#f3f4f6" metalness={0.25} roughness={0.2} wireframe={wireframeMode} />
        </mesh>
    </group>
);

const Bushing = ({ position, wireframeMode = false }) => (
    <group position={position}>
        <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.055, 0.35, 20]} />
            <meshStandardMaterial color="#b45309" metalness={0.75} roughness={0.2} wireframe={wireframeMode} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.2} wireframe={wireframeMode} />
        </mesh>
    </group>
);

const ParametricDigitalTwin = ({ spec, wireframeMode = false, modelColor = '#fbbf24', xrayMode = false }) => {
    const normalized = useMemo(() => {
        const render = spec?.render_params || {};
        const tankHeight = clamp(render.tankHeight || 2.2, 1.0, 5.8);
        const tankWidth = clamp(render.tankWidth || 1.4, 0.9, 3.8);
        const tankDepth = clamp(render.tankDepth || 1.3, 0.8, 3.8);
        const baseThickness = clamp(render.baseThickness || 0.2, 0.12, 0.35);
        const bushingCount = clamp(Number(spec?.bushings) || 2, 1, 8);
        const spacing = clamp(render.topBushingSpacing || 0.45, 0.25, 0.8);
        const type = spec?.type || 'PT';
        const resolvedShape = type === 'PT' ? 'cylindrical' : (spec?.shape || 'box');

        return {
            type,
            shape: resolvedShape,
            orientation: spec?.orientation || 'vertical',
            tankHeight,
            tankWidth,
            tankDepth,
            baseThickness,
            bushingCount,
            spacing,
        };
    }, [spec]);

    const bushingPositions = useMemo(() => {
        const start = -((normalized.bushingCount - 1) * normalized.spacing) / 2;
        return Array.from({ length: normalized.bushingCount }, (_, idx) => [
            start + idx * normalized.spacing,
            normalized.tankHeight + 0.22,
            normalized.shape === 'cylindrical' ? 0 : normalized.tankDepth * 0.2,
        ]);
    }, [normalized]);

    const insulatorPositions = useMemo(() => {
        return bushingPositions.map(([x, y, z]) => [x, y - 0.2, z]);
    }, [bushingPositions]);

    const isHorizontal = normalized.orientation === 'horizontal';
    const isCT = normalized.type === 'CT';
    const isPT = normalized.type === 'PT';

    return (
        <group rotation={isHorizontal ? [0, 0, Math.PI / 2] : [0, 0, 0]}>
            <Base
                width={normalized.tankWidth * 1.25}
                depth={normalized.tankDepth * 1.25}
                thickness={normalized.baseThickness}
                wireframeMode={wireframeMode}
            />

            <Tank
                shape={normalized.shape}
                width={normalized.tankWidth}
                height={normalized.tankHeight}
                depth={normalized.tankDepth}
                color={modelColor}
                wireframeMode={wireframeMode}
                xrayMode={xrayMode}
            />

            {isCT && (
                <>
                    <mesh position={[0, normalized.tankHeight * 0.25, 0]} castShadow receiveShadow>
                        <boxGeometry args={[normalized.tankWidth * 0.9, normalized.tankHeight * 0.45, normalized.tankDepth * 0.75]} />
                        <meshPhysicalMaterial color="#6b7280" metalness={0.88} roughness={0.25} wireframe={wireframeMode} />
                    </mesh>
                    <mesh position={[0, normalized.tankHeight * 0.9, 0]} castShadow>
                        <cylinderGeometry args={[normalized.tankWidth * 0.2, normalized.tankWidth * 0.24, normalized.tankHeight * 0.85, 26]} />
                        <meshStandardMaterial color="#e5e7eb" metalness={0.45} roughness={0.25} wireframe={wireframeMode} />
                    </mesh>
                </>
            )}

            {isPT && (
                <mesh position={[0, normalized.tankHeight * 0.12, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[normalized.tankWidth * 0.32, normalized.tankWidth * 0.36, normalized.tankHeight * 0.28, 36]} />
                    <meshStandardMaterial color="#4b5563" metalness={0.8} roughness={0.28} wireframe={wireframeMode} />
                </mesh>
            )}

            {insulatorPositions.map((position, idx) => (
                <Insulator key={`insulator-${idx}`} position={position} wireframeMode={wireframeMode} />
            ))}

            {bushingPositions.map((position, idx) => (
                <Bushing key={`bushing-${idx}`} position={position} wireframeMode={wireframeMode} />
            ))}
        </group>
    );
};

export default ParametricDigitalTwin;
