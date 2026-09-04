import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Radio } from 'lucide-react';
import { GLOBE_STAND, getGlobeStandGeometry } from '../lib/globeStandGeometry';
import { RADAR_LAYOUT, getRadarLayout } from '../lib/radarLayout';

const BRAND_RED = '#ef233c';
const BRAND_RED_LIGHT = '#ff4d6d';
const WORLD_MAP_SRC = '/world-map.png';
const STAND_GEOMETRY = getGlobeStandGeometry();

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
      data-part="globe-tooltip"
      className="pointer-events-none absolute z-50 w-48 -translate-x-1/2 -translate-y-[125%] rounded-lg border border-red-500/80 bg-[#0e080a]/95 px-2.5 py-2 font-mono text-white shadow-[0_16px_36px_rgba(239,35,60,0.38),0_4px_14px_rgba(0,0,0,0.95)] backdrop-blur-md"
      style={{
        left: tooltip.x,
        top: tooltip.y,
      }}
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

function ThreeGlobe({ onToggle, onTooltipChange, renderScale }) {
  const mountRef = useRef(null);
  const onToggleRef = useRef(onToggle);
  const onTooltipChangeRef = useRef(onTooltipChange);
  const renderScaleRef = useRef(renderScale);
  const resizeRendererRef = useRef(null);

  useEffect(() => {
    onToggleRef.current = onToggle;
  }, [onToggle]);

  useEffect(() => {
    onTooltipChangeRef.current = onTooltipChange;
  }, [onTooltipChange]);

  useEffect(() => {
    renderScaleRef.current = renderScale;
    resizeRendererRef.current?.();
  }, [renderScale]);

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
      const halfSpan = GLOBE_STAND.cameraHalfSpan;
      const camera = new THREE.OrthographicCamera(-halfSpan, halfSpan, halfSpan, -halfSpan, 0.1, 100);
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

      // The stand's bearings fix the axle. Only the child spins about its local Y.
      const axleGroup = new THREE.Group();
      axleGroup.rotation.z = STAND_GEOMETRY.axisTilt;
      scene.add(axleGroup);
      const globeGroup = new THREE.Group();
      axleGroup.add(globeGroup);

      const textureLoader = new THREE.TextureLoader();
      const mapTexture = textureLoader.load(WORLD_MAP_SRC);
      mapTexture.colorSpace = THREE.SRGBColorSpace;
      mapTexture.wrapS = THREE.RepeatWrapping;
      mapTexture.wrapT = THREE.ClampToEdgeWrapping;

      // Keep the radar visible behind the canvas, but never through the globe.
      // Only the texture overlay and atmosphere may blend; the ocean core is solid.
      globeGroup.add(new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_STAND.sphereRadius, 64, 64),
        new THREE.MeshBasicMaterial({ color: '#070709', transparent: false, opacity: 1, depthWrite: true }),
      ));

      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_STAND.sphereRadius + 0.001, 64, 64),
        new THREE.MeshBasicMaterial({
          map: mapTexture,
          transparent: true,
          opacity: 0.98,
        }),
      );
      globeGroup.add(earth);

      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.93, 40, 40),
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
              float intensity = pow(max(0.0, 0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.35);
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

        // Invisible, slightly larger mesh keeps the data-dot target comfortable to hit.
        const hitArea = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 16, 16),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
        );
        hitArea.position.copy(position);
        hitArea.userData.hotspot = hotspot;
        hitArea.userData.pin = pin;
        hitArea.userData.halo = halo;
        globeGroup.add(hitArea);

        return hitArea;
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let previousFrameTime;
      let elapsed = 0;
      const rotation = {
        currentY: 0.85,
        targetY: 0.85,
      };
      const drag = {
        active: false,
        moved: false,
        x: 0,
        y: 0,
        startX: 0,
        startY: 0,
      };
      function syncSize() {
        const width = container.clientWidth || 160;
        const height = container.clientHeight || 160;

        camera.left = -halfSpan * width / height;
        camera.right = halfSpan * width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width * renderScaleRef.current, height * renderScaleRef.current, false);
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
        hotspotMeshes.forEach((mesh) => mesh.userData.pin.scale.setScalar(1));

        if (!hit) {
          onTooltipChangeRef.current((current) => (current.visible ? { ...current, visible: false } : current));
          renderer.domElement.style.cursor = drag.active ? 'grabbing' : 'grab';
          return;
        }

        hit.object.userData.pin.scale.setScalar(1.4);
        renderer.domElement.style.cursor = 'pointer';
        const viewportRect = container.closest('[data-part="radar-viewport"]')?.getBoundingClientRect() || rect;
        onTooltipChangeRef.current({
          visible: true,
          x: Math.min(Math.max(event.clientX - viewportRect.left, 104), viewportRect.width - 104),
          y: Math.min(Math.max(event.clientY - viewportRect.top, 96), viewportRect.height - 16),
          hotspot: hit.object.userData.hotspot,
        });
      }

      function onPointerDown(event) {
        drag.active = true;
        drag.moved = false;
        drag.x = event.clientX;
        drag.y = event.clientY;
        drag.startX = event.clientX;
        drag.startY = event.clientY;
        renderer.domElement.setPointerCapture(event.pointerId);
        renderer.domElement.style.cursor = 'grabbing';
      }

      function onPointerMove(event) {
        if (drag.active) {
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;

          rotation.targetY += (dx + dy * 0.25) * 0.008;
          drag.moved = drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4;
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
        // Pointer capture keeps an ongoing drag valid beyond the canvas bounds.
        onTooltipChangeRef.current((current) => (current.visible ? { ...current, visible: false } : current));
      }

      function onWheel(event) {
        event.preventDefault();
        const factor = 0.0032;
        rotation.targetY += (event.deltaX + event.deltaY) * factor;
      }

      function onClick(event) {
        const travel = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (!drag.moved && travel <= 4) {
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
      resizeRendererRef.current = syncSize;
      syncSize();

      function animate(frameTime) {
        frameId = requestAnimationFrame(animate);

        const delta = previousFrameTime === undefined ? 0 : Math.min((frameTime - previousFrameTime) / 1000, 0.05);
        previousFrameTime = frameTime;
        elapsed += delta;

        if (!drag.active) {
          rotation.targetY += delta * 0.16;
        }

        rotation.currentY += (rotation.targetY - rotation.currentY) * 0.08;
        globeGroup.rotation.y = rotation.currentY;

        hotspotMeshes.forEach((mesh, index) => {
          mesh.visible = true;
          mesh.userData.halo.visible = true;
          const pulse = 1 + Math.sin(elapsed * 3.4 + index) * 0.24;

          mesh.userData.halo.scale.setScalar(pulse);
          mesh.userData.halo.material.opacity = 0.52 + Math.sin(elapsed * 3.4 + index) * 0.3;
        });

        renderer.render(scene, camera);
      }

      frameId = requestAnimationFrame(animate);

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

      resizeRendererRef.current = null;

      container.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, []);

  return (
    <div ref={mountRef} data-part="globe-canvas" className="relative h-full w-full">
    </div>
  );
}

function KLetter() {
  return (
    <svg data-part="logo-letter" data-letter="K" className="h-full w-0 min-w-0 flex-1" preserveAspectRatio="none" viewBox="12 10 78 90" aria-hidden="true">
      <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
      <path d="M 26 58 L 74 12 L 90 12 L 38 60 Z" fill={BRAND_RED} />
      <path d="M 32 50 L 86 100 L 70 100 L 22 56 Z" fill="#FFFFFF" />
    </svg>
  );
}

function FLetter() {
  return (
    <svg data-part="logo-letter" data-letter="F" className="h-full w-0 min-w-0 flex-1" preserveAspectRatio="none" viewBox="12 10 84 90" aria-hidden="true">
      <rect fill={BRAND_RED} height="13.5" width="84" x="12" y="10" />
      <rect fill="#FFFFFF" height="90" width="14" x="12" y="10" />
      <rect fill="#FFFFFF" height="13.5" width="56" x="12" y="48" />
    </svg>
  );
}

function GlobeHolder({ layout }) {
  return (
    <span data-component="globe-stand" data-part="logo-letter" data-letter="C" className="relative block shrink-0" style={{ width: layout.standWidth, height: layout.standHeight, top: layout.standOffsetY }}>
      <img
        src="/globe-stand.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        data-part="stand-artwork"
        className="pointer-events-none absolute select-none"
        style={STAND_GEOMETRY.imageStyle}
      />
    </span>
  );
}

function KcfMonogram({ layout, hidden, onToggle }) {
  return (
    <div
      data-part="monogram"
      aria-hidden={hidden}
      inert={hidden}
      className="absolute inset-0 z-20 origin-center will-change-transform"
      style={{
        opacity: hidden ? 0 : 1,
        transform: hidden ? 'translateY(-6px) scale(0.9)' : 'translateY(0) scale(1)',
        transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <button
        type="button"
        aria-label="Expand KCF globe"
        onClick={onToggle}
        data-part="monogram-letters"
        className="absolute flex items-start cursor-pointer"
        style={{ left: layout.rowLeft, top: layout.rowTop, width: layout.rowWidth, height: layout.letterHeight, gap: layout.gap }}
      >
        <KLetter />
        <GlobeHolder layout={layout} />
        <FLetter />
      </button>
      <div data-part="wordmark" className="absolute inset-x-0 top-[58%] flex flex-col items-center font-mono text-[11px] font-bold tracking-[0.24em] sm:text-[12px]">
        {['KATALYST', 'CONSULTING', 'FORUM'].map((word) => (
          <span key={word} className="leading-relaxed">
            <span className="text-[#ff2442]">{word[0]}</span>
            <span className="text-white">{word.slice(1)}</span>
          </span>
        ))}
        <span className="mt-2 h-0.5 w-24 bg-[#ff2442] shadow-[0_0_10px_#ff2442]" />
      </div>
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
  const [phase, setPhase] = useState('collapsed');
  const [diameter, setDiameter] = useState(280);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, hotspot: null });
  const ringRef = useRef(null);
  const isolated = phase !== 'collapsed';
  const layout = getRadarLayout(diameter);
  const globeScale = phase === 'expanded' ? layout.expansionScale : 1;
  // Preserve detail while the CSS transform scales the visual canvas.
  const renderScale = phase === 'collapsed' ? 1 : layout.expansionScale;
  const center = isolated ? { x: diameter / 2, y: diameter / 2 } : layout.globeCenter;

  useEffect(() => {
    const ring = ringRef.current;
    const updateSize = () => setDiameter(ring.clientWidth);
    const observer = new ResizeObserver(updateSize);
    updateSize();
    observer.observe(ring);
    return () => observer.disconnect();
  }, []);

  // Keep one live canvas: move first, grow second; reverse that sequence on close.
  useEffect(() => {
    if (phase === 'centering') {
      const timer = setTimeout(() => setPhase('expanded'), RADAR_LAYOUT.centerDuration);
      return () => clearTimeout(timer);
    }
    if (phase === 'shrinking') {
      const timer = setTimeout(() => setPhase('collapsed'), RADAR_LAYOUT.expandDuration);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  useEffect(() => {
    if (!isolated) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setPhase('shrinking');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isolated]);

  const toggleExpanded = useCallback(() => {
    setPhase((current) => current === 'collapsed' || current === 'shrinking' ? 'centering' : 'shrinking');
  }, []);

  const badgeStyle = {
    opacity: isolated ? 0 : 1,
    transform: isolated ? 'scale(0.88)' : 'scale(1)',
    transformOrigin: 'center',
    transition: 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
    willChange: 'opacity, transform',
    pointerEvents: 'none',
  };

  return (
    <figure data-component="strategy-radar" data-phase={phase} className="relative flex select-none items-center justify-center p-4">
      <figcaption className="sr-only">KCF strategy engine. Click the globe to expand or restore the logo. Escape also restores the logo.</figcaption>
      <div id="strategy-engine" data-part="engine-card" className="relative flex h-[340px] w-[340px] items-center justify-center overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#0c0c10]/90 p-6 shadow-2xl sm:h-[420px] sm:w-[420px] lg:h-[460px] lg:w-[460px]">
        <div data-part="radar-grid" aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-40" />
        <div aria-hidden="true" className="pointer-events-none absolute left-5 top-5 z-30 flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-900/90">
          <Radio className="h-4 w-4 text-red-400" />
        </div>

        <div ref={ringRef} data-part="radar-viewport" className="relative h-[280px] w-[280px] shrink-0 sm:h-[340px] sm:w-[340px] lg:h-[370px] lg:w-[370px]">
          <div data-part="radar-decoration" aria-hidden="true" className="pointer-events-none absolute inset-0">
            {/* A is the outermost circle; B is the next circle, 16px inside it. */}
            <div data-ring="A" className="absolute inset-0 rounded-full border border-red-500/30" />
            <div data-ring="B" style={{ inset: RADAR_LAYOUT.ringBInset }} className="absolute rounded-full border border-dashed border-zinc-700/60" />
            <div className="absolute inset-10 rounded-full border border-zinc-800/80 border-b-red-500/40 border-t-red-500/60 animate-spin-reverse-slow" />
            <div className="absolute inset-16 rounded-full border border-zinc-800 bg-zinc-950/70" />
            <div className="absolute inset-0 overflow-hidden rounded-full animate-spin-slow">
              <div className="h-1/2 w-1/2 origin-bottom-right rounded-tl-full bg-gradient-to-br from-red-600/25 via-red-600/5 to-transparent" />
            </div>
          </div>
          <div data-part="radar-badges" aria-hidden="true" className="absolute inset-0" style={badgeStyle}>
            {RADAR_BADGES.map((badge) => <RadarBadge key={badge.label} badge={badge} />)}
          </div>

          <KcfMonogram layout={layout} hidden={isolated} onToggle={toggleExpanded} />

          <div
            data-part="mounted-globe"
            data-rendered-diameter={phase === 'expanded' ? layout.expandedDiameter : layout.collapsedCanvasSize * GLOBE_STAND.sphereRadius / GLOBE_STAND.cameraHalfSpan}
            className="absolute z-30 origin-center will-change-transform"
            style={{
              left: center.x,
              top: center.y,
              width: layout.collapsedCanvasSize,
              height: layout.collapsedCanvasSize,
              transform: `translate(-50%, -50%) scale(${globeScale})`,
              transition: `left ${RADAR_LAYOUT.centerDuration}ms ${RADAR_LAYOUT.motionEasing}, top ${RADAR_LAYOUT.centerDuration}ms ${RADAR_LAYOUT.motionEasing}, transform ${RADAR_LAYOUT.expandDuration}ms ${RADAR_LAYOUT.motionEasing}`,
            }}
          >
            <ThreeGlobe onToggle={toggleExpanded} onTooltipChange={setTooltip} renderScale={renderScale} />
          </div>
          <Tooltip tooltip={tooltip} />
        </div>

        <div className="absolute inset-x-0 bottom-4 z-40 flex items-center justify-center">
          <button
            type="button"
            aria-expanded={isolated}
            aria-controls="strategy-engine"
            data-part="expand-engine"
            onClick={toggleExpanded}
            className={classNames(
              'items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1 font-mono text-[11px] text-zinc-300 hover:border-red-500/50',
              isolated ? 'sr-only focus-visible:not-sr-only focus-visible:inline-flex' : 'inline-flex',
            )}
          >
            {isolated ? 'Restore KCF logo' : 'KATALYST STRATEGY ENGINE'}
          </button>
        </div>
      </div>
    </figure>
  );
}
