"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

interface ThreeWoolBallProps {
  onCanvasReady?: (
    scrollGroup: THREE.Group,
    camera: THREE.PerspectiveCamera,
    renderer: THREE.WebGLRenderer
  ) => void;
}

export function ThreeWoolBall({ onCanvasReady }: ThreeWoolBallProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [modelLoaded, setModelLoaded] = useState(false);

  useEffect(() => {
    if (!mountRef.current || typeof window === "undefined") return;

    // Check WebGL availability
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
      if (!gl) {
        setHasWebGL(false);
        return;
      }
    } catch {
      setHasWebGL(false);
      return;
    }

    const container = mountRef.current;
    const width = container.clientWidth || 280;
    const height = container.clientHeight || 280;

    // Scene & Camera:
    // Placed at z = 6.2 with fov = 34 to guarantee zero clipping
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // TWO DECOUPLED GROUPS TO PREVENT JITTER:
    // 1. scrollGroup: Driven exclusively by GSAP ScrollTrigger timeline on scroll
    // 2. tiltGroup: Driven exclusively by RAF loop for subtle idle breathing and mouse cursor follow
    const scrollGroup = new THREE.Group();
    scene.add(scrollGroup);

    const tiltGroup = new THREE.Group();
    scrollGroup.add(tiltGroup);

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xfff6f6, 1.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(3.5, 4.5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffd6db, 1.2);
    fillLight.position.set(-3.5, -1.5, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe8ea, 2.2);
    rimLight.position.set(0, 4.0, -4.5);
    scene.add(rimLight);

    // Load the user's uploaded wool_ball.glb model
    const loader = new GLTFLoader();
    loader.load(
      "/models/wool_ball.glb",
      (gltf) => {
        const model = gltf.scene;

        // Auto-center the model geometry around (0, 0, 0)
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.y -= center.y;
        model.position.z -= center.z;

        // Scale to 2.75 units (leaves ample margin in frustum, zero clipping)
        const maxDim = Math.max(size.x, size.y, size.z);
        const desiredSize = 2.75;
        const scale = desiredSize / maxDim;
        model.scale.setScalar(scale);

        // Ensure materials have proper velvety matte spun wool response
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (mesh.material) {
              const mat = mesh.material as THREE.MeshStandardMaterial;
              mat.roughness = 0.94;
              mat.metalness = 0.02;
              mat.needsUpdate = true;
            }
          }
        });

        tiltGroup.add(model);
        setModelLoaded(true);

        if (onCanvasReady) {
          onCanvasReady(scrollGroup, camera, renderer);
        }
      },
      undefined,
      (error) => {
        console.error("Error loading wool_ball.glb:", error);
      }
    );

    // Interactive Mouse Cursor Parallax Tilt on tiltGroup only
    let mouseX = 0;
    let mouseY = 0;
    let targetRotX = 0;
    let targetRotY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x;
      mouseY = y;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 280;
      const h = container.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    // Animation Loop
    let reqId: number;
    let clock = 0;

    const animate = () => {
      reqId = requestAnimationFrame(animate);
      clock += 0.007;

      // Gentle organic idle float
      tiltGroup.position.y = Math.sin(clock * 1.3) * 0.03;

      // Smooth mouse follow
      targetRotX = mouseY * 0.16;
      targetRotY = mouseX * 0.22;
      tiltGroup.rotation.x += (targetRotX - tiltGroup.rotation.x) * 0.05;
      tiltGroup.rotation.y += (targetRotY - tiltGroup.rotation.y) * 0.05 + 0.0004;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(reqId);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [onCanvasReady]);

  if (!hasWebGL) {
    return (
      <div className="relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/wool-ball.svg"
          alt="Artisanal Wool Ball"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 flex items-center justify-center select-none cursor-pointer transition-opacity duration-500 ${
        modelLoaded ? "opacity-100" : "opacity-90"
      }`}
    />
  );
}
