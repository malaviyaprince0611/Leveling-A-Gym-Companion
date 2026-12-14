import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ScanLine } from "lucide-react";
import type { ExerciseInfo, MuscleGroup } from "@/lib/exerciseDatabase";

type MusclePart =
  | "chest" | "abs" | "back" | "lower-back" | "shoulders"
  | "biceps" | "triceps" | "forearms" | "quads" | "hamstrings" | "glutes" | "calves" | "hip-flexors";

const muscle3DMap: Record<string, MusclePart[]> = {
  "Chest": ["chest"],
  "Upper Chest": ["chest"],
  "Shoulders": ["shoulders"],
  "Triceps": ["triceps"],
  "Biceps": ["biceps"],
  "Forearms": ["forearms"],
  "Core": ["abs"],
  "Quadriceps": ["quads"],
  "Glutes": ["glutes"],
  "Hamstrings": ["hamstrings"],
  "Calves": ["calves"],
  "Lats": ["back"],
  "Lower Back": ["lower-back"],
  "Full Body": ["chest", "abs", "back", "shoulders", "quads", "hamstrings", "glutes", "calves"],
  "Hip Flexors": ["hip-flexors"],
  "Upper Back": ["back"],
  "Ankles": ["calves"],
  "Brachialis": ["biceps"],
  "Legs": ["quads", "hamstrings", "glutes", "calves"],
};

const impactColors: Record<MuscleGroup["level"], THREE.Color> = {
  primary: new THREE.Color("#ff4d5e"),
  secondary: new THREE.Color("#ffab49"),
  tertiary: new THREE.Color("#f6d365"),
};
const restingColor = new THREE.Color("#778395");

function getHighlights(muscles: MuscleGroup[]): Map<MusclePart, MuscleGroup["level"]> {
  const levels = new Map<MusclePart, MuscleGroup["level"]>();
  const rank = { primary: 3, secondary: 2, tertiary: 1 };
  muscles.forEach(muscle => {
    (muscle3DMap[muscle.name] || []).forEach(part => {
      const current = levels.get(part);
      if (!current || rank[muscle.level] > rank[current]) levels.set(part, muscle.level);
    });
  });
  return levels;
}

function MuscleShape({ part, position, scale, highlights }: {
  part?: MusclePart;
  position: [number, number, number];
  scale: [number, number, number];
  highlights: Map<MusclePart, MuscleGroup["level"]>;
}) {
  const level = part ? highlights.get(part) : undefined;
  const color = level ? impactColors[level] : restingColor;
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[1, 24, 20]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={level === "primary" ? 0.24 : level === "secondary" ? 0.12 : level === "tertiary" ? 0.06 : 0}
        roughness={0.48}
        metalness={0.03}
      />
    </mesh>
  );
}

function HumanModel({ muscles, animating, speed, exerciseName, animation }: {
  muscles: MuscleGroup[];
  animating: boolean;
  speed: number;
  exerciseName: string;
  animation?: ExerciseInfo["animation"];
}) {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const chestRef = useRef<THREE.Group>(null);
  const leftUpperArm = useRef<THREE.Group>(null);
  const rightUpperArm = useRef<THREE.Group>(null);
  const leftForearm = useRef<THREE.Group>(null);
  const rightForearm = useRef<THREE.Group>(null);
  const leftThigh = useRef<THREE.Group>(null);
  const rightThigh = useRef<THREE.Group>(null);
  const leftCalf = useRef<THREE.Group>(null);
  const rightCalf = useRef<THREE.Group>(null);
  const highlights = useMemo(() => getHighlights(muscles), [muscles]);

  useFrame(({ clock }) => {
    const root = rootRef.current;
    if (!root) return;

    const time = clock.getElapsedTime() * speed;
    const phase = (Math.sin(time * 1.7) + 1) / 2;
    const name = exerciseName.toLowerCase();
    const isPushUp = animation === "push" || name.includes("pushup") || name.includes("push-up");

    root.position.set(0, 0, gl.xr.isPresenting ? -1.5 : 0);
    root.rotation.set(0, 0, 0);
    if (chestRef.current) chestRef.current.rotation.set(0, 0, 0);
    [leftUpperArm, rightUpperArm, leftForearm, rightForearm, leftThigh, rightThigh, leftCalf, rightCalf].forEach(ref => {
      ref.current?.rotation.set(0, 0, 0);
    });

    if (!animating) return;

    const lift = Math.sin(time * 1.7) * 0.5;
    if (animation === "plank" || name.includes("plank")) {
      root.rotation.z = -Math.PI / 2;
      root.position.y = 0.95;
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.16;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.16;
      if (leftForearm.current) leftForearm.current.rotation.z = 0.16;
      if (rightForearm.current) rightForearm.current.rotation.z = -0.16;
    } else if (isPushUp) {
      // A straight, horizontal plank lowers and presses back up; elbows flex at the bottom.
      root.rotation.z = -Math.PI / 2;
      root.position.y = 0.89 + phase * 0.12;
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.16 - phase * 0.12;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.16 + phase * 0.12;
      if (leftForearm.current) leftForearm.current.rotation.z = 0.14 + phase * 0.48;
      if (rightForearm.current) rightForearm.current.rotation.z = -0.14 - phase * 0.48;
    } else if (animation === "lunge" || name.includes("lunge")) {
      const stride = Math.sin(time * 1.2) * 0.28;
      if (leftThigh.current) leftThigh.current.rotation.z = -0.18 - stride;
      if (rightThigh.current) rightThigh.current.rotation.z = 0.2 + stride;
      if (leftCalf.current) leftCalf.current.rotation.z = 0.3 + stride * 0.7;
      if (rightCalf.current) rightCalf.current.rotation.z = 0.08 - stride * 0.5;
      root.position.y = -0.08 - phase * 0.08;
    } else if (animation === "squat" || name.includes("squat")) {
      const bend = phase * 0.72;
      if (leftThigh.current) leftThigh.current.rotation.z = -bend * 0.5;
      if (rightThigh.current) rightThigh.current.rotation.z = -bend * 0.5;
      if (leftCalf.current) leftCalf.current.rotation.z = bend;
      if (rightCalf.current) rightCalf.current.rotation.z = bend;
      root.position.y = -phase * 0.16;
      if (chestRef.current) chestRef.current.rotation.z = phase * 0.06;
    } else if (animation === "curl" || name.includes("curl")) {
      if (leftForearm.current) leftForearm.current.rotation.z = -phase * 1.05;
      if (rightForearm.current) rightForearm.current.rotation.z = phase * 1.05;
    } else if (name.includes("shoulder press") || name.includes("overhead press")) {
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.85 - phase * 0.35;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.85 + phase * 0.35;
      if (leftForearm.current) leftForearm.current.rotation.z = phase * 0.12;
      if (rightForearm.current) rightForearm.current.rotation.z = -phase * 0.12;
    } else if (animation === "press" || name.includes("bench press")) {
      root.rotation.z = -Math.PI / 2;
      root.position.y = 0.9;
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.22 - phase * 0.16;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.22 + phase * 0.16;
      if (leftForearm.current) leftForearm.current.rotation.z = 0.25 + phase * 0.42;
      if (rightForearm.current) rightForearm.current.rotation.z = -0.25 - phase * 0.42;
    } else if (name.includes("leg press")) {
      if (leftThigh.current) leftThigh.current.rotation.z = -phase * 0.45;
      if (rightThigh.current) rightThigh.current.rotation.z = -phase * 0.45;
      if (leftCalf.current) leftCalf.current.rotation.z = phase * 0.38;
      if (rightCalf.current) rightCalf.current.rotation.z = phase * 0.38;
    } else if (animation === "hinge" || name.includes("deadlift")) {
      if (chestRef.current) chestRef.current.rotation.z = phase * 0.42;
      if (leftThigh.current) leftThigh.current.rotation.z = -phase * 0.16;
      if (rightThigh.current) rightThigh.current.rotation.z = -phase * 0.16;
      if (leftCalf.current) leftCalf.current.rotation.z = phase * 0.12;
      if (rightCalf.current) rightCalf.current.rotation.z = phase * 0.12;
    } else if (animation === "row" || name.includes("row")) {
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.55 + phase * 0.4;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.55 - phase * 0.4;
      if (leftForearm.current) leftForearm.current.rotation.z = -phase * 0.45;
      if (rightForearm.current) rightForearm.current.rotation.z = phase * 0.45;
    } else if (name.includes("pull")) {
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = 2.35 - phase * 0.42;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = -2.35 + phase * 0.42;
      if (leftForearm.current) leftForearm.current.rotation.z = -phase * 0.3;
      if (rightForearm.current) rightForearm.current.rotation.z = phase * 0.3;
      root.position.y = phase * 0.12;
    } else if (name.includes("dip")) {
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.22 - phase * 0.18;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.22 + phase * 0.18;
      if (leftForearm.current) leftForearm.current.rotation.z = 0.25 + phase * 0.5;
      if (rightForearm.current) rightForearm.current.rotation.z = -0.25 - phase * 0.5;
      root.position.y = -phase * 0.12;
    } else if (animation === "raise" && name.includes("calf")) {
      if (leftCalf.current) leftCalf.current.rotation.z = -phase * 0.16;
      if (rightCalf.current) rightCalf.current.rotation.z = -phase * 0.16;
      root.position.y = phase * 0.06;
    } else if (animation === "raise") {
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -phase * 0.85;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = phase * 0.85;
    } else if (animation === "bridge") {
      if (chestRef.current) chestRef.current.rotation.z = -phase * 0.12;
      root.position.y = phase * 0.08;
    } else if (animation === "step" || animation === "march" || animation === "cardio" || name.includes("burpee") || name.includes("mountain")) {
      if (leftThigh.current) leftThigh.current.rotation.z = lift * 0.45;
      if (rightThigh.current) rightThigh.current.rotation.z = -lift * 0.45;
      if (leftUpperArm.current) leftUpperArm.current.rotation.z = -0.18;
      if (rightUpperArm.current) rightUpperArm.current.rotation.z = 0.18;
      root.position.y = Math.abs(Math.sin(time * 3)) * 0.08;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Smooth, articulated mannequin: geometry is deliberately stylized, with clear front/back muscle regions. */}
      {/* Trunk: turn the chest and hips together for hinges; limbs remain independently articulated. */}
      <group ref={chestRef} position={[0, 0.91, 0]}>
        <mesh position={[0, 1.12, 0]} scale={[0.16, 0.2, 0.16]} castShadow>
          <sphereGeometry args={[1, 28, 24]} />
          <meshStandardMaterial color="#b8c2d0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.89, 0]} scale={[0.09, 0.12, 0.09]}>
          <cylinderGeometry args={[0.72, 0.85, 1, 16]} />
          <meshStandardMaterial color="#8a97a9" roughness={0.55} />
        </mesh>
        <MuscleShape position={[0, 0.53, 0]} scale={[0.34, 0.48, 0.2]} highlights={highlights} />
        <MuscleShape part="chest" position={[0, 0.65, 0.17]} scale={[0.28, 0.2, 0.055]} highlights={highlights} />
        <MuscleShape part="abs" position={[0, 0.29, 0.17]} scale={[0.2, 0.21, 0.045]} highlights={highlights} />
        <MuscleShape part="back" position={[0, 0.55, -0.17]} scale={[0.27, 0.32, 0.055]} highlights={highlights} />
        <MuscleShape part="lower-back" position={[0, 0.24, -0.16]} scale={[0.2, 0.16, 0.05]} highlights={highlights} />
        <MuscleShape position={[0, 0.03, 0]} scale={[0.3, 0.2, 0.19]} highlights={highlights} />
        <MuscleShape part="glutes" position={[0, -0.03, -0.16]} scale={[0.27, 0.14, 0.08]} highlights={highlights} />
        <MuscleShape part="hip-flexors" position={[0, 0.04, 0.17]} scale={[0.19, 0.09, 0.05]} highlights={highlights} />
        <MuscleShape part="shoulders" position={[-0.36, 0.77, 0]} scale={[0.15, 0.15, 0.15]} highlights={highlights} />
        <MuscleShape part="shoulders" position={[0.36, 0.77, 0]} scale={[0.15, 0.15, 0.15]} highlights={highlights} />

        {/* Arms hinge at the shoulders and elbows, following the trunk during hinges and floor work. */}
        {([-1, 1] as const).map(side => {
          const upper = side < 0 ? leftUpperArm : rightUpperArm;
          const forearm = side < 0 ? leftForearm : rightForearm;
          return (
            <group key={`arm-${side}`} ref={upper} position={[side * 0.4, 0.71, 0]}>
              <MuscleShape position={[0, -0.19, 0]} scale={[0.105, 0.24, 0.105]} highlights={highlights} />
              <MuscleShape part="biceps" position={[0, -0.19, 0.085]} scale={[0.09, 0.18, 0.045]} highlights={highlights} />
              <MuscleShape part="triceps" position={[0, -0.19, -0.08]} scale={[0.09, 0.18, 0.045]} highlights={highlights} />
              <group ref={forearm} position={[0, -0.39, 0]}>
                <MuscleShape position={[0, -0.17, 0]} scale={[0.085, 0.2, 0.085]} highlights={highlights} />
                <MuscleShape part="forearms" position={[0, -0.17, 0.055]} scale={[0.07, 0.16, 0.045]} highlights={highlights} />
                <MuscleShape position={[0, -0.37, 0.015]} scale={[0.07, 0.08, 0.055]} highlights={highlights} />
              </group>
            </group>
          );
        })}
      </group>

      {/* Legs hinge at the hips and knees. */}
      {([-1, 1] as const).map(side => {
        const thigh = side < 0 ? leftThigh : rightThigh;
        const calf = side < 0 ? leftCalf : rightCalf;
        return (
          <group key={`leg-${side}`} ref={thigh} position={[side * 0.15, 0.91, 0]}>
            <MuscleShape position={[0, -0.23, 0]} scale={[0.14, 0.27, 0.14]} highlights={highlights} />
            <MuscleShape part="quads" position={[0, -0.23, 0.1]} scale={[0.115, 0.23, 0.05]} highlights={highlights} />
            <MuscleShape part="hamstrings" position={[0, -0.23, -0.1]} scale={[0.11, 0.22, 0.05]} highlights={highlights} />
            <group ref={calf} position={[0, -0.47, 0]}>
              <MuscleShape position={[0, -0.21, 0]} scale={[0.1, 0.23, 0.11]} highlights={highlights} />
              <MuscleShape part="calves" position={[0, -0.21, -0.06]} scale={[0.085, 0.19, 0.05]} highlights={highlights} />
              <MuscleShape position={[0, -0.44, 0.07]} scale={[0.09, 0.05, 0.16]} highlights={highlights} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

type XRSessionLike = { end: () => Promise<void> };
type XRSystemLike = {
  isSessionSupported: (mode: "immersive-ar") => Promise<boolean>;
  requestSession: (mode: "immersive-ar", options: { optionalFeatures: string[] }) => Promise<XRSessionLike>;
};

function ARBridge({ onCapability }: { onCapability: (supported: boolean, start: (() => Promise<void>) | null) => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const xr = (navigator as Navigator & { xr?: XRSystemLike }).xr;
    if (!window.isSecureContext || !xr) {
      onCapability(false, null);
      return;
    }
    let active = true;
    xr.isSessionSupported("immersive-ar").then(supported => {
      if (!active) return;
      onCapability(supported, supported ? async () => {
        gl.xr.enabled = true;
        gl.xr.setReferenceSpaceType("local-floor");
        const session = await xr.requestSession("immersive-ar", { optionalFeatures: ["local-floor"] });
        await gl.xr.setSession(session as never);
      } : null);
    }).catch(() => onCapability(false, null));
    return () => { active = false; };
  }, [gl, onCapability]);
  return null;
}

function Scene({ muscles, animating, speed, exerciseName, animation, onARCapability }: {
  muscles: MuscleGroup[];
  animating: boolean;
  speed: number;
  exerciseName: string;
  animation?: ExerciseInfo["animation"];
  onARCapability: (supported: boolean, start: (() => Promise<void>) | null) => void;
}) {
  const { gl } = useThree();
  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} castShadow />
      <directionalLight position={[-3, 2, -3]} intensity={1.2} color="#90a8ff" />
      <HumanModel muscles={muscles} animating={animating} speed={speed} exerciseName={exerciseName} animation={animation} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <circleGeometry args={[2, 48]} />
        <meshStandardMaterial color="#202833" roughness={0.85} />
      </mesh>
      <ARBridge onCapability={onARCapability} />
      <OrbitControls enablePan={false} enableZoom minDistance={2.2} maxDistance={5.2} target={[0, 1.2, 0]} autoRotate={!animating && !gl.xr.isPresenting} autoRotateSpeed={0.7} />
    </>
  );
}

interface HumanBody3DProps {
  muscles: MuscleGroup[];
  animating: boolean;
  speed: number;
  exerciseName: string;
  animation?: ExerciseInfo["animation"];
  fullscreen?: boolean;
}

const HumanBody3D = ({ muscles, animating, speed, exerciseName, animation, fullscreen }: HumanBody3DProps) => {
  const [arAvailable, setArAvailable] = useState(false);
  const [arMessage, setArMessage] = useState("");
  const [startAR, setStartAR] = useState<(() => Promise<void>) | null>(null);
  const handleARCapability = useCallback((supported: boolean, launch: (() => Promise<void>) | null) => {
    setArAvailable(supported);
    setStartAR(() => launch);
  }, []);

  return (
    <div className={`relative w-full ${fullscreen ? "h-[70vh]" : "h-[300px]"} rounded-xl overflow-hidden`} style={{ background: "radial-gradient(ellipse at center, hsl(var(--card)) 0%, hsl(var(--background)) 100%)" }}>
      <Canvas shadows camera={{ position: [0, 1.25, 3.8], fov: 36 }} dpr={[1, 1.5]} gl={{ alpha: true }}>
        <Scene muscles={muscles} animating={animating} speed={speed} exerciseName={exerciseName} animation={animation} onARCapability={handleARCapability} />
      </Canvas>
      {arAvailable ? (
        <button type="button" onClick={() => {
          setArMessage("");
          startAR?.().catch(() => setArMessage("AR could not start. Allow motion and camera access, or continue with the 3D trainer."));
        }} className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/65 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-black/80">
          <ScanLine size={13} /> View in AR
        </button>
      ) : (
        <span className="absolute top-3 left-3 rounded-full border border-white/10 bg-black/55 px-3 py-2 text-[10px] text-white/75 backdrop-blur-md">3D · {window.isSecureContext ? "AR needs a compatible phone/browser" : "AR needs HTTPS"}</span>
      )}
      {arMessage && <p role="status" className="absolute left-3 right-3 top-14 rounded-lg bg-black/75 p-2 text-[10px] text-white">{arMessage}</p>}
    </div>
  );
};

export default HumanBody3D;
