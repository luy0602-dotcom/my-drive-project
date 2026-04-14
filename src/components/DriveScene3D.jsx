import { PerspectiveCamera, Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getScenePalette } from "../lib/sceneTheme";

const LANES = [-2.6, 0, 2.6];

function getRoadCurve(z, roadCurve) {
  const depth = Math.max(0, Math.min(1, Math.abs(z) / 160));
  return roadCurve * depth * 6.4 + Math.sin((Math.abs(z) + 18) * 0.018) * roadCurve * 0.8;
}

function getCameraBaseHeight(timeOfDay) {
  switch (timeOfDay) {
    case "아침":
      return 1.32;
    case "낮":
      return 1.36;
    case "노을":
      return 1.34;
    case "밤":
      return 1.28;
    case "새벽":
      return 1.3;
    default:
      return 1.33;
  }
}

function SkyBackdrop({ palette }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    const diagonal = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    diagonal.addColorStop(0, palette.skyTop);
    diagonal.addColorStop(0.48, palette.skyMid || palette.skyTop);
    diagonal.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = diagonal;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const verticalBlend = ctx.createLinearGradient(0, 0, 0, canvas.height);
    verticalBlend.addColorStop(0, `${palette.skyTop}cc`);
    verticalBlend.addColorStop(0.42, `${(palette.skyMid || palette.skyTop)}66`);
    verticalBlend.addColorStop(1, `${palette.skyBottom}cc`);
    ctx.fillStyle = verticalBlend;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const topGlow = ctx.createRadialGradient(
      canvas.width * 0.18,
      canvas.height * 0.14,
      0,
      canvas.width * 0.18,
      canvas.height * 0.14,
      canvas.width * 0.5
    );
    topGlow.addColorStop(0, `${palette.skyTop}dd`);
    topGlow.addColorStop(0.5, `${palette.skyTop}44`);
    topGlow.addColorStop(1, `${palette.skyTop}00`);
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const horizonGlow = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.68,
      0,
      canvas.width * 0.5,
      canvas.height * 0.68,
      canvas.width * 0.42
    );
    horizonGlow.addColorStop(0, `${(palette.skyAccent || palette.sunColor)}dd`);
    horizonGlow.addColorStop(0.38, `${(palette.skyAccent || palette.sunColor)}66`);
    horizonGlow.addColorStop(1, `${(palette.skyAccent || palette.sunColor)}00`);
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const lowerGlow = ctx.createRadialGradient(
      canvas.width * 0.78,
      canvas.height * 0.82,
      0,
      canvas.width * 0.78,
      canvas.height * 0.82,
      canvas.width * 0.72
    );
    lowerGlow.addColorStop(0, `${(palette.skyAccent || palette.skyBottom)}ee`);
    lowerGlow.addColorStop(0.42, `${palette.skyBottom}aa`);
    lowerGlow.addColorStop(1, `${palette.skyBottom}00`);
    ctx.fillStyle = lowerGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sideWash = ctx.createLinearGradient(canvas.width * 0.05, 0, canvas.width * 0.95, canvas.height);
    sideWash.addColorStop(0, "rgba(255,255,255,0.02)");
    sideWash.addColorStop(0.5, "rgba(255,255,255,0)");
    sideWash.addColorStop(1, "rgba(255,210,140,0.08)");
    ctx.fillStyle = sideWash;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sunDisc = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.68,
      0,
      canvas.width * 0.5,
      canvas.height * 0.68,
      canvas.width * 0.075
    );
    sunDisc.addColorStop(0, "rgba(255,252,233,0.98)");
    sunDisc.addColorStop(0.55, "rgba(255,248,213,0.82)");
    sunDisc.addColorStop(1, "rgba(255,245,209,0)");
    ctx.fillStyle = sunDisc;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const nextTexture = new THREE.CanvasTexture(canvas);
    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.minFilter = THREE.LinearFilter;
    nextTexture.magFilter = THREE.LinearFilter;
    nextTexture.needsUpdate = true;
    return nextTexture;
  }, [palette.skyAccent, palette.skyBottom, palette.skyMid, palette.skyTop]);

  return (
    <mesh position={[0, 24, -130]}>
      <planeGeometry args={[360, 200]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function DistantBackdrop({ palette, location, season, scenicPulse }) {
  const mountainColor = location === "숲길" ? palette.mount : palette.cliffFar;
  const ridgeColor = location === "숲길" ? palette.ridge : palette.seaRidge;
  const glow = 0.18 + scenicPulse * 0.12;

  return (
    <group position={[0, 0, -150]}>
      <mesh position={[0, 18, -40]}>
        <planeGeometry args={[360, 110]} />
        <meshBasicMaterial color={palette.haze} transparent opacity={0.34} />
      </mesh>
      {[-48, -15, 22, 56].map((x, index) => (
        <mesh key={`mount-${index}`} position={[x, 11 + (index % 2) * 2, -28 - index * 6]}>
          <coneGeometry args={[22 + index * 4, 20 + index * 5, 6]} />
          <meshStandardMaterial color={mountainColor} roughness={0.96} />
        </mesh>
      ))}
      {[-62, -30, 0, 28, 62].map((x, index) => (
        <mesh key={`ridge-${index}`} position={[x, 6.6, -10 - index * 5]}>
          <boxGeometry args={[28, 9 + (index % 3) * 2, 8]} />
          <meshStandardMaterial color={ridgeColor} roughness={0.98} />
        </mesh>
      ))}
      {season === "겨울" ? (
        <mesh position={[0, 19.5, -42]}>
          <planeGeometry args={[220, 24]} />
          <meshBasicMaterial color="#f8fbff" transparent opacity={0.07 + glow} />
        </mesh>
      ) : null}
    </group>
  );
}

function Road({ palette, distance, speed, boost, braking, roadCurve }) {
  const segmentLength = 14;
  const segmentCount = 28;
  const offset = (distance * 0.3) % segmentLength;
  const segments = new Array(segmentCount).fill(0);

  return (
    <group>
      {segments.map((_, index) => {
        const z = -index * segmentLength + offset;
        const curveOffset = getRoadCurve(z, roadCurve);
        const nextCurveOffset = getRoadCurve(z - segmentLength, roadCurve);
        const yaw = (nextCurveOffset - curveOffset) * 0.045;
        return (
          <group key={index} position={[curveOffset, 0, z]} rotation={[0, yaw, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[24, segmentLength]} />
              <meshStandardMaterial color={palette.road} metalness={0.45} roughness={0.48} />
            </mesh>

            <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[16.4, segmentLength]} />
              <meshBasicMaterial
                color={palette.roadSheen}
                transparent
                opacity={0.08 + Math.min(0.1, speed / 900)}
              />
            </mesh>

            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, segmentLength]} />
              <meshStandardMaterial
                color={boost ? "#8de8ff" : "#f3d68c"}
                emissive={boost ? "#26c8ff" : "#6c5a18"}
                emissiveIntensity={boost ? 4.5 : braking ? 0.2 : 0.45}
              />
            </mesh>

            {[-3.9, 3.9].map((x) => (
              <mesh key={x} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.08, segmentLength]} />
                <meshStandardMaterial color="#f7f7f7" emissive="#ffffff" emissiveIntensity={0.22} />
              </mesh>
            ))}

            {[-6.8, 6.8].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <mesh position={[0, 0.34, 0]}>
                  <boxGeometry args={[0.18, 0.65, segmentLength]} />
                  <meshStandardMaterial color={palette.guardrail} metalness={0.7} roughness={0.25} />
                </mesh>
                {new Array(6).fill(0).map((__, postIndex) => (
                  <mesh key={postIndex} position={[0, 0.14, -segmentLength / 2 + postIndex * 2.8]}>
                    <boxGeometry args={[0.12, 0.38, 0.12]} />
                    <meshStandardMaterial color="#9499ab" metalness={0.85} roughness={0.22} />
                  </mesh>
                ))}
              </group>
            ))}

            {[-8.8, 8.8].map((x) => (
              <mesh key={`refl-${x}`} position={[x, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.14, segmentLength]} />
                <meshBasicMaterial
                  color={boost ? "#74f3ff" : palette.roadGlow}
                  transparent
                  opacity={braking ? 0.06 : Math.min(0.6, 0.18 + speed / 240)}
                />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function Crosswalk({ entity, roadCurve }) {
  const curveOffset = getRoadCurve(entity.z, roadCurve);
  const signalColor = entity.walkColor === "red" ? "#ff6b62" : "#56a8ff";
  return (
    <group position={[curveOffset, 0, entity.z]}>
      <group position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {new Array(9).fill(0).map((_, index) => (
          <mesh key={index} position={[0, 0, -5 + index * 1.2]}>
            <planeGeometry args={[11.5, 0.62]} />
            <meshBasicMaterial color="#f4f4f2" transparent opacity={0.92} />
          </mesh>
        ))}
      </group>
      {[-5.7, 5.7].map((x, index) => (
        <group key={`walk-signal-${index}`} position={[x, 2.4, 1.8]}>
          <mesh>
            <boxGeometry args={[0.36, 3.2, 0.36]} />
            <meshStandardMaterial color="#71788b" metalness={0.78} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[1.05, 1.38, 0.34]} />
            <meshStandardMaterial color="#202631" metalness={0.64} roughness={0.26} />
          </mesh>
          <mesh position={[0, 1.48, 0.2]}>
            <circleGeometry args={[0.26, 24]} />
            <meshStandardMaterial color={signalColor} emissive={signalColor} emissiveIntensity={3.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Forest({ palette, distance, season, braking, roadCurve }) {
  const trees = useMemo(
    () =>
      new Array(120).fill(0).map((_, index) => ({
        side: index % 2 === 0 ? -1 : 1,
        x: 10 + ((index * 17) % 18),
        z: -12 - index * 5.5,
        height: 1.8 + ((index * 13) % 9) * 0.18,
        width: 0.8 + ((index * 9) % 5) * 0.12
      })),
    []
  );

  const recycleDepth = 260;
  return (
    <group>
      {trees.map((tree, index) => {
        const distanceFactor = braking ? 0 : distance * 0.34;
        const loop = ((distanceFactor + Math.abs(tree.z)) % recycleDepth) - recycleDepth;
        const z = loop;
        const x = tree.side * tree.x + getRoadCurve(z, roadCurve) * 1.25;
        return (
          <group key={index} position={[x, 0, z]}>
            <mesh position={[0, tree.height * 0.18, 0]}>
              <cylinderGeometry args={[0.12, 0.18, tree.height * 0.38, 6]} />
              <meshStandardMaterial color="#3d3028" roughness={0.9} />
            </mesh>
            <mesh position={[0, tree.height * 0.72, 0]}>
              <coneGeometry args={[tree.width, tree.height, 10]} />
              <meshStandardMaterial color={palette.tree} roughness={season === "겨울" ? 0.65 : 0.92} />
            </mesh>
            <mesh position={[0, tree.height * 0.45, -0.4]}>
              <sphereGeometry args={[tree.width * 0.72, 10, 10]} />
              <meshStandardMaterial color={palette.treeShadow} transparent opacity={0.82} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Coast({ palette, distance, braking, roadCurve }) {
  const waterRef = useRef(null);
  const horizonRef = useRef(null);
  const markers = useMemo(
    () => new Array(60).fill(0).map((_, index) => ({ z: -18 - index * 9, x: index % 2 === 0 ? -8.5 : 8.5 })),
    []
  );
  const recycleDepth = 520;

  useFrame((state) => {
    if (!waterRef.current || braking) return;
    waterRef.current.position.z = -110 + Math.sin(state.clock.elapsedTime * 0.25) * 1.4;
    horizonRef.current.position.y = 0.18 + Math.sin(state.clock.elapsedTime * 0.2) * 0.02;
  });

  return (
    <group>
      <mesh ref={waterRef} position={[16, -0.06, -110]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 620, 1, 1]} />
        <meshStandardMaterial color={palette.water} metalness={0.82} roughness={0.14} />
      </mesh>
      <mesh position={[16, 0.08, -110]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[86, 620]} />
        <meshBasicMaterial color={palette.seaHighlight} transparent opacity={0.14} />
      </mesh>
      <mesh ref={horizonRef} position={[16, 0.38, -220]}>
        <boxGeometry args={[90, 0.12, 0.12]} />
        <meshBasicMaterial color="#dff6ff" transparent opacity={0.75} />
      </mesh>
      {new Array(16).fill(0).map((_, index) => (
        <mesh
          key={`wave-${index}`}
          position={[16, 0.02 + (index % 3) * 0.02, -40 - index * 24]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[58 - index, 0.4]} />
          <meshBasicMaterial color="#e3fbff" transparent opacity={0.1 + (index % 4) * 0.03} />
        </mesh>
      ))}
      <mesh position={[-16, -0.02, -90]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[34, 500]} />
        <meshStandardMaterial color={palette.cliff} roughness={0.92} />
      </mesh>
      {markers.map((marker, index) => {
        const distanceFactor = braking ? 0 : distance * 0.28;
        const z = ((distanceFactor + Math.abs(marker.z)) % recycleDepth) - recycleDepth;
        return (
          <mesh key={index} position={[marker.x + getRoadCurve(z, roadCurve) * 1.12, 0.38, z]}>
            <boxGeometry args={[0.18, 0.76, 1.2]} />
            <meshStandardMaterial color="#b8c3d2" metalness={0.8} roughness={0.22} />
          </mesh>
        );
      })}
    </group>
  );
}

function TrafficLight({ entity, roadCurve }) {
  const colorMap = {
    red: "#ff6259",
    blue: "#58d96f",
    yellow: "#ffd96d"
  };
  const curveOffset = getRoadCurve(entity.z, roadCurve);
  const laneSides =
    entity.side === "right" ? [5.8] : entity.side === "left" ? [-5.8] : [-5.8, 5.8];
  return (
    <group position={[curveOffset, 0, entity.z]}>
      {laneSides.map((x, index) => (
        <group key={`traffic-light-${index}`} position={[x, 3.6, -1.2]}>
          <mesh>
            <boxGeometry args={[0.34, 4.2, 0.34]} />
            <meshStandardMaterial color="#71788b" metalness={0.8} roughness={0.18} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[1.55, 3.1, 0.46]} />
            <meshStandardMaterial color="#202631" metalness={0.68} roughness={0.24} />
          </mesh>
          {[
            { key: "red", y: 2.08 },
            { key: "yellow", y: 1.2 },
            { key: "blue", y: 0.32 }
          ].map((light) => {
            const active = entity.color === light.key;
            return (
              <mesh key={light.key} position={[0, light.y, 0.28]}>
                <sphereGeometry args={[0.28, 20, 20]} />
                <meshBasicMaterial color={active ? colorMap[light.key] : "#303640"} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function Pedestrian({ entity, roadCurve }) {
  const curveOffset = getRoadCurve(entity.z, roadCurve);
  return (
    <group position={[entity.x + curveOffset, 0, entity.z]} scale={[entity.scale || 1, entity.scale || 1, entity.scale || 1]}>
      <mesh position={[0, 1.1, 0]}>
        <capsuleGeometry args={[0.24, 0.9, 4, 10]} />
        <meshStandardMaterial color={entity.tint || "#d5d9e5"} />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#f7d7be" />
      </mesh>
      <mesh position={[0, 0.52, 0.08]}>
        <boxGeometry args={[0.32, 0.7, 0.24]} />
        <meshStandardMaterial color="#465160" roughness={0.72} />
      </mesh>
    </group>
  );
}

function Cat({ entity, roadCurve }) {
  const curveOffset = getRoadCurve(entity.z, roadCurve);
  const scale = entity.scale || 1;
  const tint = entity.tint || "#b98753";

  return (
    <group
      position={[entity.x + curveOffset, 0.02, entity.z]}
      scale={[scale, scale, scale]}
      rotation={[0, Math.PI / 2, 0]}
    >
      <mesh position={[0, 0.22, 0]}>
        <capsuleGeometry args={[0.12, 0.42, 4, 12]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.34} roughness={0.8} />
      </mesh>
      <mesh position={[0.22, 0.31, 0]}>
        <sphereGeometry args={[0.12, 14, 14]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.28} roughness={0.78} />
      </mesh>
      <mesh position={[0.27, 0.44, -0.06]} rotation={[0, 0, -0.25]}>
        <coneGeometry args={[0.045, 0.12, 10]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.18} roughness={0.8} />
      </mesh>
      <mesh position={[0.27, 0.44, 0.06]} rotation={[0, 0, 0.25]}>
        <coneGeometry args={[0.045, 0.12, 10]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.18} roughness={0.8} />
      </mesh>
      <mesh position={[-0.28, 0.34, 0]} rotation={[0, 0, 1.1]}>
        <cylinderGeometry args={[0.028, 0.02, 0.42, 10]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.18} roughness={0.84} />
      </mesh>
      {[
        [-0.08, 0.04, -0.08],
        [0.02, 0.04, -0.08],
        [-0.08, 0.04, 0.08],
        [0.02, 0.04, 0.08]
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]}>
          <cylinderGeometry args={[0.024, 0.024, 0.18, 8]} />
          <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.14} roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}

function Hazard({ entity, roadCurve }) {
  const curveOffset = getRoadCurve(entity.z, roadCurve);

  if (entity.type === "bomb") {
    return (
      <group position={[entity.x + curveOffset, 0.5, entity.z]}>
        <mesh castShadow>
          <sphereGeometry args={[0.46, 18, 18]} />
          <meshStandardMaterial color="#141922" metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[0.12, 0.52, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.44]} />
          <meshStandardMaterial color="#f8c66d" emissive="#ff9d00" emissiveIntensity={1.6} />
        </mesh>
      </group>
    );
  }

  if (entity.type === "car") {
    return (
      <group position={[entity.x + curveOffset, 0.42, entity.z]}>
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.7, 3.1]} />
          <meshStandardMaterial color="#8090ff" metalness={0.86} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.45, -0.18]}>
          <boxGeometry args={[1.2, 0.4, 1.2]} />
          <meshStandardMaterial color="#a4b8ff" metalness={0.72} roughness={0.16} />
        </mesh>
      </group>
    );
  }

  if (entity.type === "oncomingCar") {
    return (
      <group position={[entity.x + curveOffset, 0.42, entity.z]} rotation={[0, Math.PI, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.7, 0.72, 3.3]} />
          <meshStandardMaterial color={entity.tint || "#a1adbc"} metalness={0.84} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.46, -0.24]}>
          <boxGeometry args={[1.2, 0.42, 1.26]} />
          <meshStandardMaterial color="#c6d0dd" metalness={0.74} roughness={0.16} />
        </mesh>
        {[-0.56, 0.56].map((x) => (
          <mesh key={`lamp-${x}`} position={[x, 0.18, -1.68]}>
            <boxGeometry args={[0.4, 0.18, 0.12]} />
            <meshStandardMaterial color="#fff6cf" emissive="#fff1b4" emissiveIntensity={2.2} />
          </mesh>
        ))}
      </group>
    );
  }

  return (
    <group position={[entity.x + curveOffset, 0.3, entity.z]}>
      <mesh castShadow>
        <boxGeometry args={[1.5, 0.6, 1.5]} />
        <meshStandardMaterial color="#f7a13e" metalness={0.2} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[0.9, 0.4, 0.9]} />
        <meshStandardMaterial color="#3d4656" />
      </mesh>
    </group>
  );
}

function Explosion({ item }) {
  const scale = 1 + item.age * 3.6;
  return (
    <group position={[item.x, 0.8, item.z]}>
      <mesh scale={[scale, scale, scale]}>
        <sphereGeometry args={[0.35, 18, 18]} />
        <meshBasicMaterial
          color={item.age > 0.25 ? "#ffd86e" : "#ff754a"}
          transparent
          opacity={Math.max(0, 1 - item.age * 1.8)}
        />
      </mesh>
    </group>
  );
}

function PlayerCar({ drive, palette }) {
  const bodyColor = palette.guardrail;
  const accentColor = palette.roadGlow;
  const baseLaneX = 1.45;
  const steerTravel = 1.18;
  const boostGlow = "#ff5a4a";
  const headlightColor = drive.boostActive ? boostGlow : "#fff2c7";

  return (
    <group
      position={[baseLaneX + drive.laneOffset * steerTravel, 0.08, 3.7]}
      rotation={[0, -drive.steering * 0.18, drive.steering * 0.08]}
      scale={[0.26, 0.26, 0.26]}
    >
      <mesh position={[0, 0.58, 0.08]} castShadow>
        <boxGeometry args={[4.9, 0.58, 9.8]} />
        <meshStandardMaterial color={bodyColor} metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[0, 1.12, -0.55]} scale={[1, 1, 1.35]} castShadow>
        <sphereGeometry args={[1.52, 20, 20]} />
        <meshStandardMaterial color="#cfd9e8" metalness={0.78} roughness={0.18} />
      </mesh>
      <mesh position={[0, 1.15, -0.85]} scale={[0.88, 0.58, 1.08]}>
        <sphereGeometry args={[1.3, 18, 18]} />
        <meshStandardMaterial color="#1a2230" metalness={0.3} roughness={0.08} />
      </mesh>
      <mesh position={[0, 0.84, -3.95]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[4.12, 0.44, 0.3]} />
        <meshStandardMaterial color="#c8d1de" metalness={0.65} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.92, 4.18]} rotation={[-0.1, 0, 0]}>
        <boxGeometry args={[4.18, 0.48, 0.34]} />
        <meshStandardMaterial color="#c8d1de" metalness={0.65} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.82, 2.55]} scale={[1, 0.44, 1]}>
        <sphereGeometry args={[1.66, 18, 18]} />
        <meshStandardMaterial color={bodyColor} metalness={0.78} roughness={0.24} />
      </mesh>
      {[-2.15, 2.15].map((x) => (
        <mesh key={`mirror-${x}`} position={[x, 1.24, -1.35]} rotation={[0, 0, x < 0 ? 0.35 : -0.35]}>
          <boxGeometry args={[0.34, 0.12, 0.74]} />
          <meshStandardMaterial color="#14181f" metalness={0.45} roughness={0.28} />
        </mesh>
      ))}
      {[
        [-1.95, 0.34, -2.65],
        [1.95, 0.34, -2.65],
        [-1.95, 0.34, 2.95],
        [1.95, 0.34, 2.95]
      ].map(([x, y, z], index) => (
        <group key={index} position={[x, y, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.86, 0.86, 0.56, 22]} />
            <meshStandardMaterial color="#14181f" roughness={0.72} metalness={0.18} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.58, 16]} />
            <meshStandardMaterial color="#9aa6b3" roughness={0.36} metalness={0.82} />
          </mesh>
        </group>
      ))}
      {[-1.3, 1.3].map((x) => (
        <mesh key={`tail-${x}`} position={[x, 1.02, 4.45]}>
          <boxGeometry args={[0.72, 0.24, 0.16]} />
          <meshStandardMaterial
            color="#ff6f5d"
            emissive="#ff6f5d"
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}
      {[-1.18, 1.18].map((x) => (
        <mesh key={`head-${x}`} position={[x, 0.96, -4.55]}>
          <boxGeometry args={[0.86, 0.22, 0.16]} />
          <meshStandardMaterial
            color={drive.boostActive ? boostGlow : accentColor}
            emissive={drive.boostActive ? boostGlow : accentColor}
            emissiveIntensity={drive.boostActive ? 4.4 : 1.4}
          />
        </mesh>
      ))}
      {[-1.18, 1.18].map((x) => (
        <group key={`headlight-beam-${x}`} position={[x, 0.88, -5.1]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[1.7, 9.5, 24, 1, true]} />
            <meshBasicMaterial
              color={headlightColor}
              transparent
              opacity={drive.boostActive ? 0.18 : 0.12}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight
            position={[0, 0.12, -2.4]}
            distance={12}
            intensity={drive.boostActive ? 1.7 : 1.25}
            color={headlightColor}
          />
        </group>
      ))}
      <mesh position={[0, 0.03, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6.8, 11.4]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} />
      </mesh>
      {drive.boostActive ? (
        <>
          <mesh position={[0, 1.02, -6.25]}>
            <sphereGeometry args={[1.36, 20, 20]} />
            <meshBasicMaterial color={boostGlow} transparent opacity={0.24} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

function StreetLights({ drive, palette, settings }) {
  const poles = new Array(8).fill(0);
  const isNightScene = settings.timeOfDay === "밤" || settings.timeOfDay === "새벽";

  return (
    <group>
      {poles.map((_, index) => {
        const distanceFactor = drive.brakeHold ? 0 : drive.distance * 0.42;
        const spacing = 26;
        const z = -((index * spacing + distanceFactor) % (spacing * poles.length)) - 24;
        const roadOffset = getRoadCurve(z, drive.roadCurve);
        const side = index % 2 === 0 ? -1 : 1;
        const x = roadOffset + side * 10.8;
        const lampColor = isNightScene ? "#ffb45f" : drive.boostActive ? "#b7f6ff" : palette.sunColor;
        const lampStrength = settings.timeOfDay === "낮" ? 0.08 : settings.timeOfDay === "아침" ? 0.4 : isNightScene ? 2.4 : 1.2;
        const glowOpacity = settings.timeOfDay === "낮" ? 0.02 : settings.timeOfDay === "아침" ? 0.06 : isNightScene ? 0.12 : 0.1;
        const poleColor = isNightScene ? "#c8d3df" : "#9ba7b6";
        const armColor = isNightScene ? "#d7e1ea" : "#b7c1cd";

        return (
          <group key={`street-light-${index}`} position={[x, 0, z]}>
            <mesh position={[0, 3.6, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 7.2, 10]} />
              <meshStandardMaterial color={poleColor} metalness={0.82} roughness={0.24} />
            </mesh>
            <mesh position={[-side * 0.62, 6.9, 0]} rotation={[0, 0, side * 0.36]}>
              <boxGeometry args={[1.42, 0.08, 0.08]} />
              <meshStandardMaterial color={armColor} metalness={0.78} roughness={0.22} />
            </mesh>
            <mesh position={[-side * 1.18, 6.58, 0]}>
              <boxGeometry args={[0.42, 0.18, 0.22]} />
              <meshStandardMaterial color={armColor} metalness={0.66} roughness={0.18} />
            </mesh>
            <mesh position={[-side * 1.18, 6.46, 0.02]}>
              <boxGeometry args={[0.34, 0.06, 0.18]} />
              <meshStandardMaterial
                color={lampColor}
                emissive={lampColor}
                emissiveIntensity={lampStrength}
              />
            </mesh>
            {isNightScene ? (
              <pointLight
                position={[-side * 1.18, 6.18, 0.12]}
                distance={18}
                intensity={drive.boostActive ? 2.3 : 1.8}
                color={lampColor}
              />
            ) : null}
            {isNightScene ? (
              <>
                <mesh
                  position={[-side * 0.52, 4.3, 0.9]}
                  rotation={[Math.PI / 2.42, 0, side * 0.16]}
                >
                  <coneGeometry args={[2.45, 7.2, 24, 1, true]} />
                  <meshBasicMaterial
                    color={lampColor}
                    transparent
                    opacity={0.16}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh position={[-side * 0.58, 0.04, 1.28]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[2.7, 7.8]} />
                  <meshBasicMaterial color={lampColor} transparent opacity={glowOpacity} />
                </mesh>
              </>
            ) : null}
          </group>
        );
      })}
    </group>
  );
}

function SeasonalParticles({ palette, season, distance, braking }) {
  const particles = useMemo(
    () =>
      new Array(96).fill(0).map((_, index) => ({
        baseX: -18 + (index % 10) * 4,
        baseY: 2 + ((index * 13) % 18) * 0.48,
        baseZ: -12 - index * 3.8
      })),
    []
  );

  return (
    <group>
      {particles.map((particle, index) => {
        const fallSpeed = season === "여름" ? 0.42 : season === "겨울" ? 0.18 : 0.24;
        const fall = braking ? 0 : distance * fallSpeed;
        const z = ((Math.abs(particle.baseZ) + fall) % 210) * -1;
        const sway =
          Math.sin((distance + index * 4) * 0.04) * (season === "여름" ? 0.08 : season === "겨울" ? 0.34 : 0.46);
        const x = particle.baseX + sway;
        const yBase = season === "여름" ? particle.baseY + 4 : particle.baseY + 1.5;
        const y =
          season === "여름"
            ? yBase - ((distance * 0.45 + index * 0.7) % 12)
            : yBase - ((distance * 0.2 + index * 0.35) % 6.5);
        const scale =
          season === "여름"
            ? [0.05, 0.9, 0.04]
            : season === "겨울"
              ? [0.2, 0.2, 0.02]
              : [0.24, 0.18, 0.02];
        const opacity =
          season === "여름" ? 0.72 : season === "겨울" ? 0.88 : 0.82;
        return (
          <mesh key={index} position={[x, y, z]} rotation={[0, 0, season === "가을" ? 0.4 : 0]}>
            <planeGeometry args={[scale[0], scale[1]]} />
            <meshBasicMaterial color={palette.particle} transparent opacity={opacity} />
          </mesh>
        );
      })}
    </group>
  );
}

function SceneContent({ settings, drive }) {
  const cameraRef = useRef(null);
  const palette = useMemo(() => getScenePalette(settings), [settings]);

  useFrame((state) => {
    if (!cameraRef.current) return;
    const shake = drive.shake * 0.14;
    const baseHeight = getCameraBaseHeight(settings.timeOfDay);
    cameraRef.current.position.x = THREE.MathUtils.lerp(
      cameraRef.current.position.x,
      drive.laneOffset * 1.8 + drive.viewYaw * 1.4 + (Math.random() - 0.5) * shake,
      0.08
    );
    cameraRef.current.position.y = THREE.MathUtils.lerp(
      cameraRef.current.position.y,
      baseHeight - drive.viewPitch * 0.7 + (Math.random() - 0.5) * shake * 0.8,
      0.08
    );
    cameraRef.current.rotation.x = THREE.MathUtils.lerp(
      cameraRef.current.rotation.x,
      -0.13 + drive.viewPitch * 0.16,
      0.08
    );
    cameraRef.current.rotation.y = THREE.MathUtils.lerp(
      cameraRef.current.rotation.y,
      drive.steering * 0.14 + drive.viewYaw * 0.26,
      0.08
    );
    cameraRef.current.rotation.z = THREE.MathUtils.lerp(
      cameraRef.current.rotation.z,
      -drive.steering * 0.08,
      0.08
    );
    state.scene.fog.color.set(palette.fog);
    state.gl.toneMappingExposure = 1.02 + (drive.boostActive ? 0.18 : 0);
  });

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 1.34, 5.2]} fov={62} />
      <fog attach="fog" args={[palette.fog, 18, 140]} />
      <SkyBackdrop palette={palette} />
      <DistantBackdrop
        palette={palette}
        location={settings.location}
        season={settings.season}
        scenicPulse={drive.scenicPulse}
      />
      {settings.timeOfDay === "밤" || settings.timeOfDay === "새벽" ? (
        <Stars radius={180} depth={60} count={1200} factor={2.2} saturation={0} fade speed={0.16} />
      ) : null}
      {settings.timeOfDay === "밤" ? (
        <group>
          {new Array(18).fill(0).map((_, index) => (
            <mesh
              key={`city-light-${index}`}
              position={[-28 + index * 3.2, 3 + (index % 3) * 0.5, -78 - (index % 4) * 8]}
            >
              <boxGeometry args={[1.1, 0.5 + (index % 4) * 0.45, 1.1]} />
              <meshBasicMaterial
                color={index % 2 === 0 ? "#ffd46e" : "#8ad7ff"}
                transparent
                opacity={0.9}
              />
            </mesh>
          ))}
        </group>
      ) : null}

      <ambientLight intensity={palette.ambientIntensity} color={palette.ambientColor} />
      <directionalLight
        position={[8, 14, 7]}
        intensity={palette.sunIntensity}
        color={palette.sunColor}
        castShadow
      />
      <spotLight
        position={[0, 2.3, 4.8]}
        angle={0.42}
        penumbra={0.7}
        distance={32}
        intensity={drive.boostActive ? 6.8 : 3.2}
        color={drive.boostActive ? "#86eaff" : "#fff5d1"}
      />

      <mesh position={[0, -0.04, -100]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[250, 800]} />
        <meshStandardMaterial color={palette.terrain} roughness={0.94} />
      </mesh>

      <Road
        palette={palette}
        distance={drive.distance}
        speed={drive.displaySpeed}
        boost={drive.boostActive}
        braking={drive.brakeHold}
        roadCurve={drive.roadCurve}
      />
      <StreetLights drive={drive} palette={palette} settings={settings} />
      {settings.location === "숲길" ? (
        <Forest
          palette={palette}
          distance={drive.distance}
          season={settings.season}
          braking={drive.brakeHold}
          roadCurve={drive.roadCurve}
        />
      ) : (
        <Coast palette={palette} distance={drive.distance} braking={drive.brakeHold} roadCurve={drive.roadCurve} />
      )}
      <SeasonalParticles
        palette={palette}
        season={settings.season}
        distance={drive.distance}
        braking={drive.brakeHold}
      />
      <PlayerCar drive={drive} palette={palette} />

      {drive.entities.map((entity) => {
        if (entity.type === "signal") {
          return <TrafficLight key={entity.id} entity={entity} roadCurve={drive.roadCurve} />;
        }
        if (entity.type === "pedestrian") {
          return <Pedestrian key={entity.id} entity={entity} roadCurve={drive.roadCurve} />;
        }
        if (entity.type === "cat") {
          return <Cat key={entity.id} entity={entity} roadCurve={drive.roadCurve} />;
        }
        if (entity.type === "crosswalk") {
          return <Crosswalk key={entity.id} entity={entity} roadCurve={drive.roadCurve} />;
        }
        return <Hazard key={entity.id} entity={entity} roadCurve={drive.roadCurve} />;
      })}

      {drive.explosions.map((item) => (
        <Explosion key={item.id} item={item} />
      ))}

      {new Array(42).fill(0).map((_, index) => {
        const distanceFactor = drive.brakeHold ? 0 : drive.distance * (drive.boostActive ? 0.9 : 0.55);
        const z = -((index * 8 + distanceFactor) % 250);
        const x = LANES[index % LANES.length] * 2.7 + getRoadCurve(z, drive.roadCurve) * 1.3;
        return (
          <mesh key={`light-${index}`} position={[x, 0.12, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.08, 0.46]} />
            <meshBasicMaterial
              color={drive.boostActive ? "#7ff7ff" : index % 2 === 0 ? "#ff6ca8" : "#7cbcff"}
              transparent
              opacity={drive.brakeHold ? 0.14 : 0.85}
            />
          </mesh>
        );
      })}
    </>
  );
}

export function DriveScene3D({ settings, drive, phase, statusLabel }) {
  const shakeStyle = {
    transform: `translate(${(Math.random() - 0.5) * drive.shake * 8}px, ${(Math.random() - 0.5) * drive.shake * 6}px)`
  };

  return (
    <div className={`scene-shell ${phase === "driving" ? "immersive" : ""}`} style={shakeStyle}>
      <Canvas dpr={[1, 1.1]}>
        <SceneContent settings={settings} drive={drive} />
      </Canvas>

      <div className={`speed-overlay ${drive.boostActive ? "boost" : ""} ${drive.brakeHold ? "braking" : ""}`}>
        <div className="vignette" />
        <div className="motion-lines" />
        <div
          className="center-line-warning"
          style={{ opacity: drive.centerLineWarning || 0 }}
        />
        <div className="status-pulse">{statusLabel}</div>
        <div className="event-chip">{drive.activeEventLabel}</div>
        <div
          className="camera-flash"
          style={{ opacity: drive.flash }}
        />
      </div>
    </div>
  );
}
