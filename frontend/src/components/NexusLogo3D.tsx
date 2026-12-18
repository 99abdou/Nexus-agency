import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { NexusMark } from './NexusLogo';

// Coordonnées reprises du symbole SVG NexusMark (viewBox 0 0 64 64).
const toWorld = (x: number, y: number): [number, number, number] => [(x - 32) / 8, (32 - y) / 8, 0];

const STROKE_A: [number, number][] = [
  [22.5, 11.5],
  [22.5, 19.5],
  [41.5, 44.5],
  [41.5, 52.5],
];
const STROKE_B: [number, number][] = [
  [41.5, 11.5],
  [41.5, 19.5],
  [22.5, 44.5],
  [22.5, 52.5],
];
const NODES: [number, number][] = [
  [32, 8],
  [32, 56],
  [8, 32],
  [56, 32],
];

const AMBER = 0xf9a818;
const WHITE = 0xffffff;
const TUBE_RADIUS = 4.6 / 16;
const RING_TUBE = 4 / 16;
const NODE_RADIUS = 4.2 / 8;

function polylineToPath(points: [number, number][]) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...toWorld(points[i][0], points[i][1]));
    const b = new THREE.Vector3(...toWorld(points[i + 1][0], points[i + 1][1]));
    path.add(new THREE.LineCurve3(a, b));
  }
  return path;
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function NexusLogo3D() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  // Animation GSAP du bloc marque "NEXUS agency" + slogan
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const intro = gsap.timeline({ defaults: { ease: 'back.out(1.7)' } });

        intro
          .from('.nx-brand3d-letter', {
            y: 26,
            scale: 0.78,
            rotateX: -55,
            duration: 0.65,
            stagger: 0.06,
            clearProps: 'transform',
          })
          .from(
            '.nx-brand3d-sub-letter',
            {
              y: 16,
              scale: 0.85,
              duration: 0.48,
              stagger: 0.045,
              clearProps: 'transform',
            },
            '-=0.35',
          );

        // Vague lumineuse continue sur "NEXUS" puis "agency"
        const wave = gsap.timeline({
          repeat: -1,
          repeatDelay: 1.6,
          delay: 0.9,
        });

        wave
          .to('.nx-brand3d-letter', {
            y: -7,
            scale: 1.08,
            color: '#FFD166',
            duration: 0.34,
            ease: 'sine.inOut',
            stagger: { each: 0.06, yoyo: true, repeat: 1 },
          })
          .to(
            '.nx-brand3d-sub-letter',
            {
              y: -3,
              color: '#F9A818',
              duration: 0.28,
              ease: 'sine.inOut',
              stagger: { each: 0.045, yoyo: true, repeat: 1 },
            },
            '-=0.25',
          );

        if (wordmarkRef.current) {
          const quickRotateY = gsap.quickTo(wordmarkRef.current, 'rotateY', {
            duration: 0.55,
            ease: 'power3.out',
          });
          const quickRotateX = gsap.quickTo(wordmarkRef.current, 'rotateX', {
            duration: 0.55,
            ease: 'power3.out',
          });

          const onMove = (e: PointerEvent) => {
            const rect = root.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            quickRotateY(nx * 10);
            quickRotateX(-ny * 8);
          };
          const onLeave = () => {
            quickRotateY(0);
            quickRotateX(0);
          };

          root.addEventListener('pointermove', onMove);
          root.addEventListener('pointerleave', onLeave);

          return () => {
            root.removeEventListener('pointermove', onMove);
            root.removeEventListener('pointerleave', onLeave);
          };
        }
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [fallback]);

  // Scène WebGL Three.js pilotée par GSAP
  useEffect(() => {
    const mount = mountRef.current;
    const root = rootRef.current;
    if (!mount || !root) return;

    if (!isWebGLAvailable()) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 13.4);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.PointLight(AMBER, 1.8, 20);
    rim.position.set(-5, -3, 4);
    scene.add(rim);

    const logo = new THREE.Group();
    scene.add(logo);

    const amberMat = new THREE.MeshStandardMaterial({
      color: AMBER,
      metalness: 0.38,
      roughness: 0.28,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: WHITE,
      metalness: 0.1,
      roughness: 0.22,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      geometries.push(geo);
      logo.add(new THREE.Mesh(geo, mat));
    };

    add(new THREE.TorusGeometry(3, RING_TUBE, 18, 128), amberMat);
    add(new THREE.TubeGeometry(polylineToPath(STROKE_A), 64, TUBE_RADIUS, 16, false), amberMat);
    add(new THREE.TubeGeometry(polylineToPath(STROKE_B), 64, TUBE_RADIUS, 16, false), amberMat);
    for (const [x, y] of NODES) {
      const sphere = new THREE.SphereGeometry(NODE_RADIUS, 24, 16);
      add(sphere, whiteMat);
      logo.children[logo.children.length - 1].position.set(...toWorld(x, y));
    }

    const resize = () => {
      const w = mount.clientWidth || 320;
      const h = mount.clientHeight || w;
      const aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.position.z = aspect < 1 ? 13.4 / aspect : 13.4;
      camera.updateProjectionMatrix();
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const pointerOffset = { x: 0, y: 0 };
    const spinState = { y: 0 };

    const quickTiltY = gsap.quickTo(pointerOffset, 'y', { duration: 0.6, ease: 'power3.out' });
    const quickTiltX = gsap.quickTo(pointerOffset, 'x', { duration: 0.6, ease: 'power3.out' });

    const onPointerMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      quickTiltY(nx * 0.95);
      quickTiltX(ny * 0.55);
    };
    const onPointerLeave = () => {
      quickTiltY(0);
      quickTiltX(0);
    };
    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerleave', onPointerLeave);

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Entrée dynamique GSAP sur l'objet Three.js
      gsap.from(logo.scale, {
        x: 0.55,
        y: 0.55,
        z: 0.55,
        duration: 1.05,
        ease: 'back.out(1.6)',
      });
      gsap.from(spinState, {
        y: -Math.PI * 0.75,
        duration: 1.15,
        ease: 'power3.out',
      });
      // Rotation continue et flottement vertical pilotés par GSAP
      gsap.to(spinState, {
        y: `+=${Math.PI * 2}`,
        duration: 24,
        repeat: -1,
        ease: 'none',
      });
      gsap.to(logo.position, {
        y: 0.14,
        duration: 2.3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    });

    const renderTick = () => {
      logo.rotation.y = spinState.y + pointerOffset.y;
      logo.rotation.x = pointerOffset.x;
      renderer.render(scene, camera);
    };
    gsap.ticker.add(renderTick);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      gsap.ticker.remove(renderTick);
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    return () => {
      gsap.ticker.remove(renderTick);
      mm.revert();
      observer.disconnect();
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      amberMat.dispose();
      whiteMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={rootRef} className="nx-brand3d-stage" style={{ touchAction: 'none' }}>
      {fallback ? (
        <div className="nx-logo3d nx-logo3d-fallback" aria-label="Emblème NEXUS agency">
          <NexusMark size={180} animated />
        </div>
      ) : (
        <div
          ref={mountRef}
          className="nx-logo3d nx-brand3d-canvas"
          role="img"
          aria-label="Logo 3D NEXUS agency"
        />
      )}

      <div ref={wordmarkRef} className="nx-brand3d-wordmark" aria-label="NEXUS agency">
        <div className="nx-brand3d-title" aria-hidden="true">
          {'NEXUS'.split('').map((ch, idx) => (
            <span className="nx-brand3d-letter" key={`${ch}-${idx}`}>
              {ch}
            </span>
          ))}
        </div>
        <div className="nx-brand3d-sub" aria-hidden="true">
          {'agency'.split('').map((ch, idx) => (
            <span className="nx-brand3d-sub-letter" key={`${ch}-${idx}`}>
              {ch}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
