import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Float, Stars, Environment } from '@react-three/drei';

function Orb() {
  const meshRef = useRef();

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.1;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.15;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={meshRef} args={[1.5, 64, 64]}>
        <MeshDistortMaterial
          color="#FAFAF9" // Off-white surface reflection
          attach="material"
          distort={0.4} // Soft organic distortion
          speed={1.5}
          roughness={0.1}
          metalness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.1}
          emissive="#0D9488" // Emerald core
          emissiveIntensity={0.6}
        />
      </Sphere>
    </Float>
  );
}

function FloatingParticles() {
  return (
    <Stars
      radius={10}
      depth={50}
      count={1500}
      factor={4}
      saturation={0}
      fade
      speed={1}
    />
  );
}

export default function Hero3D() {
  return (
    <div className="absolute inset-0 -z-10 h-full w-full opacity-80 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.5} color="#14B8A6" />
        
        <Orb />
        <FloatingParticles />
        <Environment preset="city" />
      </Canvas>
      {/* Soft gradient overlay to blend 3D with the page background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background"></div>
    </div>
  );
}
