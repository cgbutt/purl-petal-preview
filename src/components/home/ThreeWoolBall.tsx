"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { WOOL_BALL_POSTER_DATA_URI } from "@/lib/wool-ball-poster-data";

interface ThreeWoolBallProps {
  reducedMotion?: boolean;
  onCanvasReady?: (
    scrollGroup: THREE.Group,
    camera: THREE.PerspectiveCamera,
    renderer: THREE.WebGLRenderer
  ) => void;
}

/**
 * Fully opaque, synchronous inline WebP poster matching frame 0 of wool_ball.glb.
 * Embedded directly in SSR HTML so the ball never flashes missing behind the thread & shadow
 * even on cache-disabled throttled connections, reduced motion, or WebGL/GLB failure.
 */
export function WoolBallInlinePoster({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={WOOL_BALL_POSTER_DATA_URI}
      alt="Artisanal Wool Ball"
      width={280}
      height={280}
      decoding="sync"
      className={`w-full h-full object-contain pointer-events-none select-none ${className}`}
    />
  );
}

export function ThreeWoolBall({ reducedMotion = false, onCanvasReady }: ThreeWoolBallProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);

  useEffect(() => {
    if (reducedMotion || !wrapperRef.current || !mountRef.current || typeof window === "undefined") {
      return;
    }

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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setHasWebGL(false);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scrollGroup = new THREE.Group();
    scene.add(scrollGroup);

    const tiltGroup = new THREE.Group();
    scrollGroup.add(tiltGroup);

    scene.add(new THREE.AmbientLight(0xfff6f6, 1.4));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(3.5, 4.5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffd6db, 1.2);
    fillLight.position.set(-3.5, -1.5, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe8ea, 2.2);
    rimLight.position.set(0, 4.0, -4.5);
    scene.add(rimLight);

    let disposed = false;
    let isVisible = true;
    let isModelReady = false;
    let loadedModel: THREE.Object3D | null = null;
    let reqId: number | null = null;
    let firstFrameRafId: number | null = null;
    let clock = 0;

    let mouseX = 0;
    let mouseY = 0;
    let targetRotX = 0;
    let targetRotY = 0;

    const renderSingleFrame = () => {
      if (disposed || !isModelReady) return;
      renderer.render(scene, camera);
    };

    const stopLoop = () => {
      if (reqId !== null) {
        cancelAnimationFrame(reqId);
        reqId = null;
      }
    };

    const startLoop = () => {
      if (disposed || reqId !== null || !isVisible || !isModelReady || document.hidden) return;
      const animate = () => {
        if (disposed || !isVisible || document.hidden) {
          reqId = null;
          return;
        }
        reqId = requestAnimationFrame(animate);
        clock += 0.007;

        tiltGroup.position.y = Math.sin(clock * 1.3) * 0.03;
        targetRotX = mouseY * 0.16;
        targetRotY = mouseX * 0.22;
        tiltGroup.rotation.x += (targetRotX - tiltGroup.rotation.x) * 0.05;
        tiltGroup.rotation.y += (targetRotY - tiltGroup.rotation.y) * 0.05 + 0.0004;

        renderer.render(scene, camera);
      };
      reqId = requestAnimationFrame(animate);
    };

    const loader = new GLTFLoader();
    loader.load(
      "/models/wool_ball.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        loadedModel = model;

        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.y -= center.y;
        model.position.z -= center.z;

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.scale.setScalar(2.75 / maxDim);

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
        isModelReady = true;

        // Paint the first WebGL frame and wait until the compositor commits before hiding the opaque poster
        renderSingleFrame();
        if (onCanvasReady) {
          onCanvasReady(scrollGroup, camera, renderer);
        }
        startLoop();

        firstFrameRafId = requestAnimationFrame(() => {
          if (!disposed) {
            setFirstFrameReady(true);
          }
        });
      },
      undefined,
      (error) => {
        console.error("Error loading wool_ball.glb:", error);
        if (!disposed) setLoadFailed(true);
      }
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          renderSingleFrame();
          startLoop();
        } else {
          stopLoop();
        }
      },
      { rootMargin: "120px 0px" }
    );
    observer.observe(wrapperRef.current);

    const handleVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleMouseMove = (e: MouseEvent) => {
      if (!isVisible) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 280;
      const h = container.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderSingleFrame();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      stopLoop();
      if (firstFrameRafId !== null) cancelAnimationFrame(firstFrameRafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);

      if (loadedModel) {
        loadedModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.geometry?.dispose();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mat) => mat?.dispose?.());
          }
        });
      }
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [onCanvasReady, reducedMotion]);

  const showStaticFallback = reducedMotion || !hasWebGL || loadFailed;

  return (
    <div
      ref={wrapperRef}
      className="relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 flex items-center justify-center select-none cursor-pointer"
    >
      {/* Fully opaque same-size inline poster kept visible until first WebGL frame commits (zero network flash) */}
      {(!firstFrameReady || showStaticFallback) && (
        <WoolBallInlinePoster className="absolute inset-0 z-10" />
      )}

      {!showStaticFallback && (
        <div
          ref={mountRef}
          className={`w-full h-full flex items-center justify-center ${firstFrameReady ? "opacity-100" : "opacity-0"
            }`}
        />
      )}
    </div>
  );
}
