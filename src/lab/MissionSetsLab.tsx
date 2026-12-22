import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

import { BLOCK, FARM, HOME, LAMPS, SPOTS } from '../components/mission/missionLayout'
import { VAN_LOGO_PANEL } from '../components/mission/props/kitHelpers'
import { ServiceVan } from '../components/mission/props/ServiceVan'
import { BlockSet } from '../components/mission/sets/BlockSet'
import { FarmSet } from '../components/mission/sets/FarmSet'
import { HomeSet } from '../components/mission/sets/HomeSet'

type SetKey = 'van' | 'farm' | 'block' | 'home'

type CameraPreset = {
  id: string
  label: string
  pos: [number, number, number]
  target: [number, number, number]
}

const SET_LABELS: Record<SetKey, string> = {
  van: 'Бус (ServiceVan)',
  farm: 'Ферма (FarmSet)',
  block: 'Блок (BlockSet)',
  home: 'Къща (HomeSet)',
}

const PRESETS: Record<SetKey, CameraPreset[]> = {
  van: [
    { id: 'front', label: '3/4 предница (−Z)', pos: [4.2, 2.2, -5.2], target: [0, 1.15, -0.2] },
    { id: 'rear', label: 'Задни врати (+Z)', pos: [0.2, 1.65, 5.9], target: [0, 1.25, 1.2] },
    { id: 'left', label: 'Ляв панел лого', pos: [-4.4, 1.35, 0.7], target: [-VAN_LOGO_PANEL.x, VAN_LOGO_PANEL.y, VAN_LOGO_PANEL.z] },
    { id: 'right', label: 'Десен панел лого', pos: [4.4, 1.35, 0.7], target: [VAN_LOGO_PANEL.x, VAN_LOGO_PANEL.y, VAN_LOGO_PANEL.z] },
  ],
  farm: [
    { id: 'ext', label: 'Отвън (+Z)', pos: [11, 6.2, 17], target: [0, 2.8, 0] },
    { id: 'in1', label: 'Вътре: вход (y=1.6)', pos: [0, 1.6, 7.6], target: [0, 1.5, -2] },
    { id: 'in2', label: 'Вътре: щети (spill)', pos: [-0.8, 1.6, 4.4], target: [SPOTS.farmSpill[0], 0.5, SPOTS.farmSpill[2]] },
    { id: 'in3', label: 'Вътре: склад (−Z)', pos: [0, 1.6, -1.2], target: [0, 1.4, -7.8] },
    { id: 'back', label: 'Отвън (−Z)', pos: [-10, 5.2, -16], target: [0, 2.5, 0] },
  ],
  block: [
    { id: 'ext', label: 'Отвън: фасада', pos: [12, 9.5, 22], target: [0, 6.8, 0] },
    { id: 'in1', label: 'Вътре: вход (y=1.6)', pos: [0, 1.6, 7.4], target: [0, 1.4, 1.0] },
    { id: 'shaft', label: 'Вътре: шахта', pos: [-0.6, 1.6, 5.9], target: [SPOTS.blockShaft[0] + 0.4, 0.9, SPOTS.blockShaft[2]] },
    { id: 'kitchen', label: 'Вътре: кухня (y=1.6)', pos: [0, 1.6, -0.2], target: [0.8, 1.15, -4.2] },
    { id: 'counter', label: 'Плот и хляб', pos: [1.1, 1.55, -1.4], target: [SPOTS.kitchenCounter[0] + 0.3, SPOTS.kitchenCounter[1] + 0.05, SPOTS.kitchenCounter[2]] },
    { id: 'back', label: 'Отвън (−Z)', pos: [-11, 8.2, -20], target: [0, 5.8, 0] },
  ],
  home: [
    { id: 'ext', label: 'Отвън (+Z)', pos: [9.5, 4.8, 14], target: [0, 2.2, 0] },
    { id: 'in1', label: 'Вътре: вход (y=1.6)', pos: [0, 1.6, 5.5], target: [0, 1.35, -1.5] },
    { id: 'bed', label: 'Вътре: легло', pos: [0.2, 1.55, 2.8], target: [SPOTS.bed[0], 0.65, SPOTS.bed[2]] },
    { id: 'living', label: 'Вътре: дневна', pos: [0.8, 1.5, 1.1], target: [SPOTS.sofa[0] + 0.5, 0.85, SPOTS.sofa[2]] },
    { id: 'porch', label: 'Веранда / финал (−Z)', pos: [-5.5, 2.9, -15.2], target: [0, 2.0, -5.5] },
  ],
}

type RenderStats = { calls: number; triangles: number; glCalls: number; glTriangles: number; buildMs: number }

function CameraRig({ preset }: { preset: CameraPreset }) {
  const { camera } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)

  useEffect(() => {
    camera.position.set(...preset.pos)
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target)
      controlsRef.current.update()
    } else {
      camera.lookAt(...preset.target)
    }
  }, [camera, preset])

  return <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI * 0.495} />
}

function StatsProbe({
  setKey,
  compact,
  groupRef,
  onStats,
}: {
  setKey: SetKey
  compact: boolean
  groupRef: React.RefObject<THREE.Group | null>
  onStats: (s: RenderStats) => void
}) {
  const { gl } = useThree()
  const pendingRef = useRef(0)
  const buildMsRef = useRef(0)

  useEffect(() => {
    pendingRef.current = 4
    buildMsRef.current = performance.now()
  }, [setKey, compact])

  useFrame(() => {
    if (pendingRef.current <= 0) return
    pendingRef.current -= 1
    if (pendingRef.current === 0) {
      let meshCount = 0
      let triCount = 0
      groupRef.current?.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          meshCount += 1
          const geo = obj.geometry
          if (geo.index) triCount += geo.index.count / 3
          else if (geo.attributes.position) triCount += geo.attributes.position.count / 3
        }
      })
      onStats({
        calls: meshCount,
        triangles: Math.round(triCount),
        glCalls: gl.info.render.calls,
        glTriangles: gl.info.render.triangles,
        buildMs: Math.round(performance.now() - buildMsRef.current),
      })
    }
  })

  return null
}

function CorridorHelper({ depth }: { depth: number }) {
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(3.0, 3.0, depth)), [depth])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <lineSegments position={[0, 1.5, 0]} geometry={geo}>
      <lineBasicMaterial color="#c80f0f" transparent opacity={0.55} />
    </lineSegments>
  )
}

export function MissionSetsLab() {
  const [activeSet, setActiveSet] = useState<SetKey>('van')
  const [compact, setCompact] = useState(false)
  const [showCorridor, setShowCorridor] = useState(false)
  const [showSpots, setShowSpots] = useState(false)
  const [presetIdx, setPresetIdx] = useState(0)
  const [stats, setStats] = useState<RenderStats | null>(null)
  const setGroupRef = useRef<THREE.Group | null>(null)

  const presets = PRESETS[activeSet]
  const currentPreset = presets[Math.min(presetIdx, presets.length - 1)]

  const selectSet = (next: SetKey) => {
    setActiveSet(next)
    setPresetIdx(0)
    setStats(null)
  }

  const depth = activeSet === 'farm' ? FARM.depth : activeSet === 'block' ? BLOCK.depth : activeSet === 'home' ? HOME.depth : 6
  const lampList = activeSet === 'van' ? [] : LAMPS[activeSet]

  const triBudget = compact ? 20000 : 60000
  const triOk = stats ? stats.triangles <= triBudget : true
  const callsOk = stats ? stats.calls <= 10 : true

  return (
    <section className="section">
      <div className="section-heading">
        <p className="eyebrow">Dev Lab — Задание 7</p>
        <h1>3D среди и служебен бус</h1>
      </div>

      <div className="glass-card" style={{ display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          {(Object.keys(SET_LABELS) as SetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`button ${activeSet === key ? 'button-primary' : 'button-secondary'}`}
              style={{ minHeight: '2.6rem', padding: '0.4rem 1rem' }}
              onClick={() => selectSet(key)}
            >
              {SET_LABELS[key]}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          {presets.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className={`button ${presetIdx === idx ? 'button-primary' : 'button-secondary'}`}
              style={{ minHeight: '2.2rem', padding: '0.3rem 0.85rem', fontSize: '0.88rem' }}
              onClick={() => setPresetIdx(idx)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center', fontSize: '0.9rem', fontWeight: 600 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
            compact (телефон)
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input type="checkbox" checked={showCorridor} onChange={(e) => setShowCorridor(e.target.checked)} />
            коридор |x| &lt; 1.5
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <input type="checkbox" checked={showSpots} onChange={(e) => setShowSpots(e.target.checked)} />
            точки SPOTS
          </label>

          {stats && (
            <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', gap: '0.85rem', fontWeight: 500 }}>
              <span style={{ color: callsOk ? 'inherit' : '#c80f0f' }}>
                среда calls: <strong>{stats.calls}</strong> / 10
              </span>
              <span style={{ color: triOk ? 'inherit' : '#c80f0f' }}>
                среда tris: <strong>{stats.triangles.toLocaleString('bg-BG')}</strong> / {triBudget.toLocaleString('bg-BG')}
              </span>
              <span style={{ opacity: 0.78 }}>
                gl.info: <strong>{stats.glCalls}</strong> calls · <strong>{stats.glTriangles.toLocaleString('bg-BG')}</strong> tris
              </span>
              <span>
                буфер: <strong>{stats.buildMs} ms</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          height: '580px',
          width: '100%',
          marginTop: '1rem',
          borderRadius: '18px',
          overflow: 'hidden',
          border: '1px solid rgba(17,17,17,0.1)',
          background: '#252630',
        }}
      >
        <Canvas
          shadows={!compact}
          dpr={compact ? 1 : [1, 2]}
          camera={{ fov: 46, near: 0.1, far: 120, position: currentPreset.pos }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        >
          <color attach="background" args={['#2b2d38']} />
          <fog attach="fog" args={['#2b2d38', 26, 68]} />

          {/* Осветление САМО в тестовия /lab (самите среди нямат светлини!) */}
          <ambientLight intensity={0.42} color="#d6dce8" />
          <hemisphereLight args={['#a9b6cf', '#6e5c4e', 0.65]} />
          <directionalLight
            position={[14, 22, 16]}
            intensity={1.35}
            color="#ffe6c8"
            castShadow={!compact}
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-18}
            shadow-camera-right={18}
            shadow-camera-top={18}
            shadow-camera-bottom={-18}
          />
          <directionalLight position={[-12, 10, -14]} intensity={0.55} color="#b7c6e0" />

          {lampList.map((pos, i) => (
            <pointLight key={i} position={pos} intensity={14} distance={14} decay={1.6} color="#ffcf91" />
          ))}

          {/* Земна равнина */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial color="#3c3a37" roughness={0.95} />
          </mesh>

          <group ref={setGroupRef}>
            {activeSet === 'van' && <ServiceVan key={`van-${compact}`} compact={compact} />}
            {activeSet === 'farm' && <FarmSet key={`farm-${compact}`} compact={compact} />}
            {activeSet === 'block' && <BlockSet key={`block-${compact}`} compact={compact} />}
            {activeSet === 'home' && <HomeSet key={`home-${compact}`} compact={compact} />}
          </group>

          {showCorridor && <CorridorHelper depth={depth} />}

          {showSpots && activeSet === 'van' && (
            <>
              <mesh position={[VAN_LOGO_PANEL.x + 0.01, VAN_LOGO_PANEL.y, VAN_LOGO_PANEL.z]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[VAN_LOGO_PANEL.width, VAN_LOGO_PANEL.height]} />
                <meshBasicMaterial color="#c80f0f" transparent opacity={0.28} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[-VAN_LOGO_PANEL.x - 0.01, VAN_LOGO_PANEL.y, VAN_LOGO_PANEL.z]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[VAN_LOGO_PANEL.width, VAN_LOGO_PANEL.height]} />
                <meshBasicMaterial color="#c80f0f" transparent opacity={0.28} side={THREE.DoubleSide} />
              </mesh>
            </>
          )}

          {showSpots && activeSet === 'farm' && (
            <>
              {SPOTS.farmStations.map((p, i) => (
                <mesh key={i} position={[p[0], 0.12, p[2]]}>
                  <boxGeometry args={[0.6, 0.24, 0.5]} />
                  <meshBasicMaterial color="#c80f0f" wireframe />
                </mesh>
              ))}
            </>
          )}

          <CameraRig preset={currentPreset} />
          <StatsProbe setKey={activeSet} compact={compact} groupRef={setGroupRef} onStats={setStats} />
        </Canvas>
      </div>
    </section>
  )
}
