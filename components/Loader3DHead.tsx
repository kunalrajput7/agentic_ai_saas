// components/Loader3DHead.tsx

"use client";
import { Suspense, useRef, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
// @ts-expect-error: FBXLoader has no types
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { useLoader } from "@react-three/fiber";
import { PerspectiveCamera, OrbitControls } from "@react-three/drei";
import { motion } from "framer-motion";

function HeadModel() {
  const meshRef = useRef<any>();
  const fbx = useLoader(FBXLoader, "/head.fbx");

  // Animation: slowly rotate and zoom-in
  useFrame(({ camera }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      // Optionally animate scale here if you want zoom-in on mount
      meshRef.current.scale.x = meshRef.current.scale.y = meshRef.current.scale.z =
        1.1 + 0.1 * Math.sin(Date.now() * 0.001);
    }
    // Camera animation (optional)
    camera.position.z = 140; // farther for fbx scale, adjust as needed
  });

  return <primitive object={fbx} ref={meshRef} />;
}

export default function Loader3DHead() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className="flex flex-col items-center justify-center h-screen"
    >
      <div className="w-full flex items-center justify-center" style={{ height: 320 }}>
        <Canvas camera={{ fov: 45, position: [0, 0, 140] }}>
          <ambientLight intensity={1} />
          <directionalLight position={[10, 20, 30]} intensity={2} />
          <Suspense fallback={null}>
            <HeadModel />
            {/* Optionally add <OrbitControls enableZoom={false} enablePan={false} /> */}
          </Suspense>
        </Canvas>
      </div>
      <motion.div
        className="text-lg font-medium text-gray-800 mt-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.7 }}
      >
        Loading agents...
      </motion.div>
    </motion.div>
  );
}
