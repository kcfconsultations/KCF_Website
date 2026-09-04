import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Radio } from 'lucide-react';

const BRAND_RED = '#ef233c';
const BRAND_RED_LIGHT = '#ff4d6d';
const WORLD_MAP_SRC = '/world-map.png';

const HOTSPOTS = [
  {
    lat: 40.7128,
    lon: -74.006,
    label: 'Deal Advisory',
    metric: '$1.4B+ M&A Closed',
    tag: 'NYC Desk',
    category: 'M&A & Capital',
  },
  {
    lat: 51.5074,
    lon: -0.1278,
    label: 'Katalyst Engine',
    metric: '99.4% Predictive Velocity',
    tag: 'London HQ',
    category: 'Deep Tech & AI',
  },
  {
    lat: 25.2048,
    lon: 55.2708,
    label: 'Impact & ESG',
    metric: '+42% Measurable ESG Yield',
    tag: 'Dubai Hub',
    category: 'Sustainable Infra',
  },
  {
    lat: 1.3521,
    lon: 103.8198,
    label: 'GTM Strategy',
    metric: '3.4x Enterprise ARR Pace',
    tag: 'Singapore',
    category: 'Commercialization',
  },
  {
    lat: 37.7749,
    lon: -122.4194,
    label: 'Venture Synthesis',
    metric: '18 Portfolio Unicorns',
    tag: 'SF Lab',
    category: 'Growth Advisory',
  },
];

const RADAR_BADGES = [
  {
    label: 'DEAL ADVISORY',
    className: 'top-[8%] left-[13%] sm:left-[17%]',
    active: true,
  },
  {
    label: 'IMPACT',
    className: 'top-[34%] right-[-1%] sm:right-[2%]',
    active: false,
  },
  {
    label: 'GTM STRATEGY',
    className: 'bottom-[10%] right-[8%] sm:right-[14%]',
    active: true,
  },
];

function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

function disposeThreeScene(scene, renderer) {
  scene.traverse((object) => {
    if (object.geometry) {
      object.geometry.dispose();
    }

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.filter(Boolean).forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value && typeof value.dispose === 'function') {
          value.dispose();
        }
      });

      material.dispose();
    });
  });

  renderer.dispose();
}

function latLonToVector3(THREE, lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function Tooltip({ tooltip }) {
  if (!tooltip.visible || !tooltip.hotspot) return null;

  return (
    <div
      className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-[125%] whitespace-nowrap rounded-lg border border-red-500/80 bg-[#0e080a]/95 px-2.5 py-2 font-mono text-white shadow-[0_16px_36px_rgba(239,35,60,0.38),0_4px_14px_rgba(0,0,0,0.95)] backdrop-blur-md"
      style={{ left: tooltip.x, top: tooltip.y }}
    >
      <div className="mb-1 flex items-center justify-between gap-2.5">
        <span className="text-[9px] font-bold uppercase text-red-400">{tooltip.hotspot.category}</span>
        <span className="rounded bg-red-500/25 px-1.5 py-0.5 text-[9px] font-semibold text-red-200">
          {tooltip.hotspot.tag}
        </span>
      </div>
      <div className="text-xs font-bold text-white">{tooltip.hotspot.label}</div>
      <div className="mt-0.5 text-[11px] font-semibold text-red-300">{tooltip.hotspot.metric}</div>
    </div>
  );
}

function ThreeGlobe({ expanded, onToggle }) {
  const mountRef = useRef(null);
  const expandedRef = useRef(expanded);
  const onToggleRef = useRef(onToggle);
  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    hotspot: null,
  });

  useEffect(() => {
    expandedRef.current = expanded;
  }, [expanded]);

  useEffect(() => {
    onToggleRef.current = onToggle;
  }, [onToggle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const cleanups = [];
    let frameId = 0;
    let resizeObserver;
    let rendererInstance;
    let sceneInstance;
    let disposed = false;

    import('three').then((THREE) => {
      if (disposed || !mountRef.current) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });

      sceneInstance = scene;
      rendererInstance = renderer;

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.domElement.className = 'h-full w-full';
      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.style.touchAction = 'none';
      container.appendChild(renderer.domElement);

      camera.position.set(0, 0, 3.15);

      const globeGroup = new THREE.Group();
      globeGroup.rotation.z = 0.18;
      scene.add(globeGroup);

      const textureLoader = new THREE.TextureLoader();
      const mapTexture = textureLoader.load(WORLD_MAP_SRC);
      mapTexture.colorSpace = THREE.SRGBColorSpace;
      mapTexture.wrapS = THREE.RepeatWrapping;
      mapTexture.wrapT = THREE.ClampToEdgeWrapping;

      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 64, 64),
        new THREE.MeshBasicMaterial({
          map: mapTexture,
          transparent: true,
          opacity: 0.98,
        }),
      );
      globeGroup.add(earth);

      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.99, 40, 40),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          transparent: true,
          uniforms: {
            glowColor: { value: new THREE.Color(BRAND_RED) },
          },
          vertexShader: `
            varying vec3 vNormal;

            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec3 vNormal;
            uniform vec3 glowColor;

            void main() {
              float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.35);
              gl_FragColor = vec4(glowColor, intensity * 0.82);
            }
          `,
        }),
      );
      globeGroup.add(atmosphere);

      const wireframe = new THREE.Mesh(
        new THREE.SphereGeometry(0.912, 24, 16),
        new THREE.MeshBasicMaterial({
          color: BRAND_RED,
          wireframe: true,
          transparent: true,
          opacity: 0.16,
        }),
      );
      globeGroup.add(wireframe);

      const orbit = new THREE.Mesh(
        new THREE.RingGeometry(1.08, 1.095, 96),
        new THREE.MeshBasicMaterial({
          color: BRAND_RED_LIGHT,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.32,
        }),
      );
      orbit.rotation.x = Math.PI / 2.45;
      globeGroup.add(orbit);

      const hotspotMeshes = HOTSPOTS.map((hotspot) => {
        const position = latLonToVector3(THREE, hotspot.lat, hotspot.lon, 0.925);
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 16, 16),
          new THREE.MeshBasicMaterial({ color: BRAND_RED_LIGHT }),
        );
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.052, 0.082, 24),
          new THREE.MeshBasicMaterial({
            color: 0xff7588,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
          }),
        );

        pin.position.copy(position);
        pin.userData.hotspot = hotspot;
        halo.position.copy(position.clone().multiplyScalar(1.008));
        halo.lookAt(position.clone().multiplyScalar(2));
        pin.userData.halo = halo;

        globeGroup.add(pin);
        globeGroup.add(halo);

        return pin;
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const clock = new THREE.Clock();
      const rotation = {
        currentX: 0.2,
        currentY: 0.85,
        targetX: 0.2,
        targetY: 0.85,
      };
      const drag = {
        active: false,
        moved: false,
        x: 0,
        y: 0,
      };
      let globeScale = expandedRef.current ? 1.22 : 0.98;

      function syncSize() {
        const width = container.clientWidth || 160;
        const height = container.clientHeight || 160;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      }

      function updatePointer(event) {
        const rect = renderer.domElement.getBoundingClientRect();

        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        return rect;
      }

      function updateHotspotHover(event) {
        const rect = updatePointer(event);
        raycaster.setFromCamera(pointer, camera);

        const [hit] = raycaster.intersectObjects(hotspotMeshes);
        hotspotMeshes.forEach((mesh) => mesh.scale.setScalar(1));

        if (!hit) {
          setTooltip((current) => (current.visible ? { ...current, visible: false } : current));
          renderer.domElement.style.cursor = drag.active ? 'grabbing' : 'grab';
          return;
        }

        hit.object.scale.setScalar(1.4);
        renderer.domElement.style.cursor = 'pointer';
        setTooltip({
          visible: true,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          hotspot: hit.object.userData.hotspot,
        });
      }

      function onPointerDown(event) {
        drag.active = true;
        drag.moved = false;
        drag.x = event.clientX;
        drag.y = event.clientY;
        renderer.domElement.setPointerCapture(event.pointerId);
        renderer.domElement.style.cursor = 'grabbing';
      }

      function onPointerMove(event) {
        if (drag.active) {
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;

          rotation.targetY += dx * 0.008;
          rotation.targetX += dy * 0.008;
          drag.moved = drag.moved || Math.abs(dx) > 2 || Math.abs(dy) > 2;
          drag.x = event.clientX;
          drag.y = event.clientY;
        }

        updateHotspotHover(event);
      }

      function onPointerUp(event) {
        drag.active = false;
        if (renderer.domElement.hasPointerCapture(event.pointerId)) {
          renderer.domElement.releasePointerCapture(event.pointerId);
        }
        renderer.domElement.style.cursor = 'grab';
      }

      function onPointerLeave() {
        drag.active = false;
        setTooltip((current) => (current.visible ? { ...current, visible: false } : current));
      }

      function onWheel(event) {
        event.preventDefault();
        const factor = 0.0032;
        rotation.targetY += (event.deltaX || (event.shiftKey ? event.deltaY : 0)) * factor;
        rotation.targetX += event.deltaY * factor;
      }

      function onClick() {
        raycaster.setFromCamera(pointer, camera);
        if (!drag.moved && raycaster.intersectObjects(hotspotMeshes).length === 0) {
          onToggleRef.current();
        }
      }

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerUp);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
      renderer.domElement.addEventListener('click', onClick);

      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(container);
      syncSize();

      function animate() {
        frameId = requestAnimationFrame(animate);

        const delta = clock.getDelta();
        const elapsed = clock.getElapsedTime();
        const targetScale = expandedRef.current ? 1.24 : 0.98;

        if (!drag.active) {
          rotation.targetY += delta * 0.16;
        }

        rotation.currentX += (rotation.targetX - rotation.currentX) * 0.08;
        rotation.currentY += (rotation.targetY - rotation.currentY) * 0.08;
        globeScale += (targetScale - globeScale) * 0.08;

        globeGroup.rotation.x = rotation.currentX;
        globeGroup.rotation.y = rotation.currentY;
        globeGroup.scale.setScalar(globeScale);
        orbit.rotation.z += delta * 0.08;

        hotspotMeshes.forEach((mesh, index) => {
          const pulse = 1 + Math.sin(elapsed * 3.4 + index) * 0.24;

          mesh.userData.halo.scale.setScalar(pulse);
          mesh.userData.halo.material.opacity = 0.52 + Math.sin(elapsed * 3.4 + index) * 0.3;
        });

        renderer.render(scene, camera);
      }

      animate();

      cleanups.push(() => {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('wheel', onWheel);
        renderer.domElement.removeEventListener('click', onClick);
      });
    });

    return () => {
      disposed = true;

      cleanups.forEach((cleanup) => cleanup());
      resizeObserver?.disconnect();

      if (frameId) {
        cancelAnimationFrame(frameId);
      }

      if (sceneInstance && rendererInstance) {
        disposeThreeScene(sceneInstance, rendererInstance);
      }

      container.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, []);

  return (
    <div ref={mountRef} data-part="globe-canvas" className="relative h-full w-full">
      <Tooltip tooltip={tooltip} />
    </div>
  );
}

function KLetter() {
  return (
    <div className="relative flex h-[68px] w-[58px] items-center justify-center sm:h-[86px] sm:w-[74px] lg:h-[96px] lg:w-[82px]">
      <svg className="h-full w-full drop-shadow-[0_0_18px_rgba(239,35,60,0.18)]" fill="none" viewBox="0 0 100 110" aria-hidden="true">
        <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
        <path d="M 26 58 L 74 12 L 90 12 L 38 60 Z" fill={BRAND_RED} />
        <path d="M 32 50 L 86 100 L 70 100 L 22 56 Z" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

function FLetter() {
  return (
    <div className="relative flex h-[68px] w-[56px] items-center justify-center sm:h-[86px] sm:w-[72px] lg:h-[96px] lg:w-[80px]">
      <svg className="h-full w-full drop-shadow-[0_0_18px_rgba(239,35,60,0.18)]" fill="none" viewBox="0 0 100 110" aria-hidden="true">
        <rect fill={BRAND_RED} height="13.5" width="84" x="12" y="10" />
        <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
        <rect fill="#FFFFFF" height="13.5" width="56" x="12" y="48" />
      </svg>
    </div>
  );
}

function GlobeHolder({ expanded, onToggle }) {
  return (
    <div
      className={classNames(
        'relative flex h-[92px] w-[92px] items-center justify-center sm:h-[116px] sm:w-[116px] lg:h-[128px] lg:w-[128px]',
        expanded && 'z-40',
      )}
    >
      <svg
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible drop-shadow-[0_0_18px_rgba(239,35,60,0.28)]"
        fill="none"
        viewBox="0 0 128 128"
        aria-hidden="true"
      >
        <path
          d="M 91 19 C 69 3 32 14 22 45 C 12 77 34 112 70 112 C 78 112 86 110 93 106"
          stroke="rgba(255,255,255,0.98)"
          strokeLinecap="round"
          strokeWidth="11"
        />
        <path
          d="M 93 15 C 67 -6 22 8 10 45 C -3 84 25 124 68 124 C 79 124 90 121 99 116"
          stroke="rgba(239,35,60,0.42)"
          strokeLinecap="round"
          strokeWidth="2"
        />
        <path d="M 48 25 L 77 105" stroke="rgba(255,255,255,0.9)" strokeLinecap="round" strokeWidth="3.5" />
        <circle cx="48" cy="25" fill={BRAND_RED} r="5.5" />
        <circle cx="77" cy="105" fill={BRAND_RED} r="5.5" />
        <path d="M 70 108 L 58 123" stroke="rgba(255,255,255,0.9)" strokeLinecap="round" strokeWidth="4" />
        <path d="M 35 124 L 82 124" stroke={BRAND_RED} strokeLinecap="round" strokeWidth="6" />
      </svg>

      <div
        className={classNames(
          'relative z-10 rounded-full transition-[height,width,filter] duration-700 ease-out',
          expanded
            ? 'h-[126px] w-[126px] sm:h-[160px] sm:w-[160px] lg:h-[178px] lg:w-[178px] drop-shadow-[0_0_34px_rgba(239,35,60,0.34)]'
            : 'h-[74px] w-[74px] sm:h-[94px] sm:w-[94px] lg:h-[104px] lg:w-[104px] drop-shadow-[0_0_18px_rgba(239,35,60,0.24)]',
        )}
      >
        <ThreeGlobe expanded={expanded} onToggle={onToggle} />
      </div>

      <svg
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        fill="none"
        viewBox="0 0 128 128"
        aria-hidden="true"
      >
        <path
          d="M 21 45 C 13 72 28 100 54 109"
          stroke="rgba(255,255,255,0.42)"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <path
          d="M 12 47 C 5 75 20 107 49 119"
          stroke="rgba(239,35,60,0.35)"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

function KcfWordmark() {
  return (
    <div className="mt-3 flex select-none flex-col items-start space-y-1 font-mono text-[9px] font-bold tracking-[0.24em] sm:mt-4 sm:text-[10px] sm:tracking-[0.28em] lg:text-[11px]">
      {['KATALYST', 'CONSULTING', 'FORUM'].map((word) => (
        <div key={word} className="flex items-center">
          <span className="w-4 font-black text-[#ff2442]">{word[0]}</span>
          <span className="text-white">{word.slice(1)}</span>
        </div>
      ))}
      <div className="mt-1 h-0.5 w-full bg-[#ff2442] shadow-[0_0_10px_#ff2442]" />
    </div>
  );
}

function KcfMonogram({ expanded, onToggle }) {
  return (
    <div
      className={classNames(
        'relative flex flex-col items-center justify-center transition-transform duration-700 ease-out',
        expanded ? 'scale-[1.12]' : 'scale-100',
      )}
    >
      <div className="flex select-none items-center justify-center gap-1 sm:gap-2">
        <KLetter />
        <GlobeHolder expanded={expanded} onToggle={onToggle} />
        <FLetter />
      </div>
      <KcfWordmark />
    </div>
  );
}

function RadarBadge({ badge }) {
  return (
    <div
      className={classNames(
        'absolute z-20 flex items-center gap-1.5 rounded-full border bg-black/65 px-2 py-1 font-mono text-[8px] font-semibold text-zinc-200 shadow-[0_8px_20px_rgba(0,0,0,0.5)] backdrop-blur-md sm:gap-2 sm:px-2.5 sm:text-[9px]',
        badge.className,
        badge.active ? 'border-red-500/45' : 'border-white/15',
      )}
    >
      <span
        className={classNames(
          'h-1.5 w-1.5 rounded-full',
          badge.active ? 'bg-red-500 shadow-[0_0_8px_#ef233c]' : 'bg-white/70',
        )}
      />
      <span>{badge.label}</span>
    </div>
  );
}

export default function RadarVisual() {
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef(null);

  const updateTilt = useCallback((event) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;

    setRotateX(-(y / rect.height) * 16);
    setRotateY((x / rect.width) * 16);
  }, []);

  const resetTilt = useCallback(() => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((current) => !current);
  }, []);

  return (
    <figure data-component="strategy-radar" className="relative flex select-none items-center justify-center p-4">
      <figcaption className="sr-only">KCF strategy engine: interactive globe and advisory themes.</figcaption>
      <div className="pointer-events-none absolute -z-10 h-72 w-72 rounded-full bg-red-600/15 blur-3xl sm:h-96 sm:w-96" />

      <div
        ref={containerRef}
        id="strategy-engine"
        data-part="engine-card"
        onMouseMove={updateTilt}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={resetTilt}
        style={{
          perspective: '1000px',
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transition: isHovered ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out',
        }}
        className={classNames(
          'group relative flex h-[340px] w-[340px] items-center justify-center overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0c0c10]/90 p-6 shadow-2xl sm:h-[420px] sm:w-[420px] lg:h-[460px] lg:w-[460px]',
          isExpanded && 'border-red-500/45 shadow-red-950/40 lg:h-[500px] lg:w-[500px]',
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-40" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,36,66,0.16)_0%,rgba(12,12,16,0.18)_62%,rgba(12,12,16,0.92)_100%)]" />

        <div className="absolute left-5 top-5 z-30 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-900/90">
            <Radio className="h-4 w-4 animate-pulse text-red-400 transition-colors" />
          </div>
        </div>

        <div className="relative flex h-[280px] w-[280px] items-center justify-center rounded-full border border-zinc-800 sm:h-[340px] sm:w-[340px] lg:h-[370px] lg:w-[370px]">
          <div className="absolute inset-0 rounded-full border border-red-500/30 transition-colors group-hover:border-red-500/50" />
          <div className="absolute inset-4 rounded-full border border-dashed border-zinc-700/60 animate-spin-slow" />
          <div className="absolute inset-10 rounded-full border border-zinc-800/80 border-b-red-500/40 border-t-red-500/60 animate-spin-reverse-slow" />
          <div className="absolute inset-16 rounded-full border border-zinc-800 bg-zinc-950/70 backdrop-blur-sm" />

          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full" style={{ animation: 'spinSlow 6s linear infinite' }}>
            <div className="h-1/2 w-1/2 origin-bottom-right rounded-tl-full bg-gradient-to-br from-red-600/35 via-red-600/5 to-transparent" />
          </div>

          {RADAR_BADGES.map((badge) => (
            <RadarBadge key={badge.label} badge={badge} />
          ))}

          <div className="relative z-30 flex h-[210px] w-[240px] items-center justify-center transition-transform duration-500 group-hover:scale-[1.03] sm:h-[250px] sm:w-[300px] lg:h-[270px] lg:w-[330px]">
            <div className="pointer-events-none absolute inset-x-8 bottom-6 top-6 rounded-full bg-red-600/10 blur-xl" />
            <KcfMonogram expanded={isExpanded} onToggle={toggleExpanded} />
          </div>

          <div className="pointer-events-none absolute h-px w-full bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
          <div className="pointer-events-none absolute h-full w-px bg-gradient-to-b from-transparent via-zinc-800 to-transparent" />
        </div>

        <div className="absolute inset-x-0 bottom-4 z-40 flex items-center justify-center">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls="strategy-engine"
            data-part="expand-engine"
            onClick={toggleExpanded}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1 font-mono text-[11px] text-zinc-300 shadow-md transition-colors hover:border-red-500/50 hover:bg-red-950/60"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            <span>{isExpanded ? 'COLLAPSE STRATEGY ENGINE' : 'KATALYST STRATEGY ENGINE'}</span>
          </button>
        </div>
      </div>
    </figure>
  );
}
