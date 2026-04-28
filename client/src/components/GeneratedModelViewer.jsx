import React, { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, useGLTF } from '@react-three/drei';

const ModelContent = ({ modelUrl }) => {
  const gltf = useGLTF(modelUrl);
  const scene = useMemo(() => gltf.scene.clone(), [gltf.scene]);
  return <primitive object={scene} scale={1} />;
};

const GeneratedModelViewer = ({ modelUrl }) => {
  if (!modelUrl) {
    return null;
  }

  return (
    <div className="w-full rounded-xl overflow-hidden border border-gray-200 bg-white" style={{ height: '380px' }}>
      <Canvas camera={{ position: [2.5, 2, 3], fov: 50 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 6, 3]} intensity={1.1} />
        <Suspense fallback={null}>
          <ModelContent modelUrl={modelUrl} />
          <Environment preset="city" />
        </Suspense>
        <OrbitControls enablePan enableZoom enableRotate />
      </Canvas>
    </div>
  );
};

export default GeneratedModelViewer;
