"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html, Line, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "next-themes";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { awsIconFor } from "@/lib/aws-icons";

// Three.js materials can't parse oklch()/var() CSS values directly - resolve
// a CSS color expression to a browser-computed rgb() string via a detached
// element instead, so our theme tokens still drive the scene's colors.
function resolveCssColor(cssValue: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const el = document.createElement("div");
  el.style.color = cssValue;
  document.body.appendChild(el);
  const resolved = getComputedStyle(el).color;
  document.body.removeChild(el);
  return resolved || fallback;
}

// Keyed on resolvedTheme so the scene re-reads the tokens when the user
// toggles dark mode. On the server (and before next-themes resolves) this
// yields the fallbacks; the Three.js scene is client-only so nothing in the
// SSR HTML depends on these values.
function useThemeColors() {
  const { resolvedTheme } = useTheme();
  return useMemo(
    () => ({
      primary: resolveCssColor("var(--color-primary)", "#6366f1"),
      border: resolveCssColor("var(--color-border)", "#94a3b8"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resolvedTheme is the trigger, not a direct input
    [resolvedTheme]
  );
}

export interface FlowStep {
  label: string;
  serviceSlug?: string;
}

const SPACING = 3.4;
const TRAVEL_SECONDS = 1.4;
const DWELL_SECONDS = 1.1;
const SEGMENT_SECONDS = TRAVEL_SECONDS + DWELL_SECONDS;

function positionsFor(count: number): THREE.Vector3[] {
  const width = (count - 1) * SPACING;
  return Array.from({ length: count }, (_, i) => {
    const x = i * SPACING - width / 2;
    const y = Math.sin(i * 0.9) * 0.4;
    return new THREE.Vector3(x, y, 0);
  });
}

function NodeLabel({ label, active }: { label: string; active: boolean }) {
  return (
    <Html center distanceFactor={9} position={[0, -0.95, 0]} style={{ pointerEvents: "none" }}>
      <div
        className={`max-w-[150px] text-center leading-tight rounded-md px-2 py-1 text-[13px] font-medium shadow-sm border transition-colors ${
          active ? "bg-primary text-primary-foreground border-primary" : "bg-card/90 text-foreground border-border"
        }`}
      >
        {label}
      </div>
    </Html>
  );
}

function ServiceStepNode({
  position,
  slug,
  label,
  active,
  accentColor,
  onClick,
}: {
  position: THREE.Vector3;
  slug: string;
  label: string;
  active: boolean;
  accentColor: string;
  onClick: () => void;
}) {
  const texture = useTexture(awsIconFor(slug));
  const scale = active ? 1.22 : 1;
  return (
    <group position={position}>
      <mesh
        scale={scale}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "auto")}
      >
        <planeGeometry args={[1.3, 1.3]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} />
      </mesh>
      {active && (
        <mesh position={[0, 0, -0.05]} scale={scale * 1.25}>
          <planeGeometry args={[1.3, 1.3]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.25} toneMapped={false} />
        </mesh>
      )}
      <NodeLabel label={label} active={active} />
    </group>
  );
}

function GenericStepNode({
  position,
  label,
  active,
  onClick,
}: {
  position: THREE.Vector3;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  const scale = active ? 1.25 : 1;
  return (
    <group position={position}>
      <mesh
        scale={scale}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "auto")}
      >
        <icosahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial
          color={active ? "#f59e0b" : "#94a3b8"}
          emissive={active ? "#f59e0b" : "#000000"}
          emissiveIntensity={active ? 0.5 : 0}
          roughness={0.4}
        />
      </mesh>
      <NodeLabel label={label} active={active} />
    </group>
  );
}

function FlowPulse({ points, t }: { points: THREE.Vector3[]; t: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const segments = points.length - 1;

  useFrame(() => {
    if (!ref.current || segments <= 0) return;
    const clamped = Math.max(0, Math.min(segments, t));
    const seg = Math.min(segments - 1, Math.floor(clamped));
    const localT = Math.max(0, Math.min(1, clamped - seg));
    const a = points[seg];
    const b = points[seg + 1];
    ref.current.position.lerpVectors(a, b, localT);
  });

  if (segments <= 0) return null;

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.14, 20, 20]} />
      <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={2.2} toneMapped={false} />
    </mesh>
  );
}

// Camera distance at which the whole flow (plus margin for icons/labels)
// fits horizontally, given the canvas aspect ratio and the camera's fov.
function useFitDistance(points: THREE.Vector3[]) {
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  return useMemo(() => {
    const width = points.length > 1 ? points[points.length - 1].x - points[0].x : 0;
    const halfWidth = width / 2 + 2.2;
    const aspect = size.width / Math.max(1, size.height);
    const vfov = (camera as THREE.PerspectiveCamera).fov ?? 45;
    const halfV = THREE.MathUtils.degToRad(vfov / 2);
    const halfH = Math.atan(Math.tan(halfV) * aspect);
    return Math.max(6, halfWidth / Math.tan(halfH));
  }, [points, size.width, size.height, camera]);
}

function CameraFit({ distance }: { distance: number }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.position.set(0, 1.2, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, distance]);
  return null;
}

function Scene({
  steps,
  playing,
  activeIndex,
  onPick,
  primaryColor,
  borderColor,
}: {
  steps: FlowStep[];
  playing: boolean;
  activeIndex: number;
  onPick: (i: number) => void;
  primaryColor: string;
  borderColor: string;
}) {
  const points = useMemo(() => positionsFor(steps.length), [steps.length]);
  const fitDistance = useFitDistance(points);
  // Elapsed animation time lives in state (not a ref) because the pulse
  // position and the active node are derived from it during render.
  const [elapsed, setElapsed] = useState(0);

  useFrame((_, delta) => {
    if (playing) setElapsed((v) => v + delta);
  });

  const segmentCount = Math.max(1, steps.length - 1);
  const totalDuration = segmentCount * SEGMENT_SECONDS;
  const loopT = totalDuration > 0 ? elapsed % totalDuration : 0;
  const rawSegment = Math.floor(loopT / SEGMENT_SECONDS);
  const withinSegment = loopT - rawSegment * SEGMENT_SECONDS;
  const travelT = Math.max(0, Math.min(1, withinSegment / TRAVEL_SECONDS));
  const progress = Math.min(segmentCount, rawSegment + travelT);
  const livePulseIndex = withinSegment < TRAVEL_SECONDS ? rawSegment + 1 : rawSegment + 1;
  const effectiveActive = activeIndex >= 0 ? activeIndex : livePulseIndex;

  return (
    <>
      <ambientLight intensity={0.9} />
      <pointLight position={[0, 4, 6]} intensity={40} />
      <Line points={points} color={borderColor} lineWidth={2} />
      {steps.map((s, i) =>
        s.serviceSlug ? (
          <ServiceStepNode
            key={i}
            position={points[i]}
            slug={s.serviceSlug}
            label={s.label}
            active={effectiveActive === i}
            accentColor={primaryColor}
            onClick={() => onPick(i)}
          />
        ) : (
          <GenericStepNode
            key={i}
            position={points[i]}
            label={s.label}
            active={effectiveActive === i}
            onClick={() => onPick(i)}
          />
        )
      )}
      {activeIndex < 0 && <FlowPulse points={points} t={progress} />}
      <CameraFit distance={fitDistance} />
      <OrbitControls enablePan={false} minDistance={fitDistance * 0.35} maxDistance={fitDistance * 1.6} />
    </>
  );
}

export function PatternFlow3D({ steps }: { steps: FlowStep[] }) {
  const [playing, setPlaying] = useState(true);
  const [pickedIndex, setPickedIndex] = useState(-1);
  const { primary, border } = useThemeColors();

  const captionIndex = pickedIndex >= 0 ? pickedIndex : null;
  const caption = captionIndex !== null ? steps[captionIndex] : null;

  return (
    <div className="space-y-2">
      <div className="relative h-[360px] w-full overflow-hidden rounded-xl border bg-muted/20">
        <Canvas camera={{ position: [0, 1.5, 7], fov: 45 }}>
          {/* One boundary for the whole scene: nothing (labels, the per-frame
              animation) mounts until every icon texture has resolved, which
              avoids drei's <Html> roots being torn down mid-render. */}
          <Suspense fallback={null}>
            <Scene
              steps={steps}
              playing={playing && pickedIndex < 0}
              activeIndex={pickedIndex}
              onPick={(i) => setPickedIndex((prev) => (prev === i ? -1 : i))}
              primaryColor={primary}
              borderColor={border}
            />
          </Suspense>
        </Canvas>
        <div className="absolute top-3 right-3 flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setPickedIndex(-1);
              setPlaying((p) => !p);
            }}
          >
            {playing && pickedIndex < 0 ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {playing && pickedIndex < 0 ? "Pause" : "Play"}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        {caption
          ? `Step ${captionIndex! + 1} of ${steps.length}: ${caption.label}`
          : "Drag to orbit, scroll to zoom, click a node to pause and inspect it."}
      </p>
    </div>
  );
}
