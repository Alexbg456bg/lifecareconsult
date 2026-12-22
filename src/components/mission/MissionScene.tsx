import { memo, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { surfaces } from './kit/surfaces'
import { MissionWorld } from './MissionWorld'
import { SET_Z } from './missionLayout'
import { ServiceVan } from './props/ServiceVan'
import { BlockSet } from './sets/BlockSet'
import { FarmSet } from './sets/FarmSet'
import { HomeSet } from './sets/HomeSet'
import { VAN_ARRIVAL, VAN_FINAL } from './journey'

export type MissionSceneProps = {
  /** Време на историята в „сцени“ (0..7), движи се от скрола */
  storyRef: RefObject<number>
  /** Портретен екран: за всяка сцена — горна и долна граница на мястото извън текста (0..1 от височината) */
  freeRef: RefObject<Array<[top: number, bottom: number]>>
  compact: boolean
  /** false, когато 3D секцията е извън екрана */
  active: boolean
  onReady: () => void
  /** Рязък скок (бутон към сцена): кадърът се затъмнява за миг */
  onCut: (dark: boolean) => void
  /** Видеокартата е „изпуснала“ сцената — страницата минава на статични кадри */
  onLost: () => void
}

const FULL: [number, number] = [0, 1]
const VAN_LOGO = { x: 1.03, y: 1.25, z: 0.7, size: 0.92 }

/** Материали → живата част → бус → ферма → блок → къща: по една стъпка на кадър, за да не замръзва страницата. */
const STEPS = 6

function StagedWorld(props: MissionSceneProps) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step >= STEPS) return
    const timer = window.setTimeout(() => {
      if (step === 0) surfaces()
      setStep(step + 1)
    }, 20)
    return () => window.clearTimeout(timer)
  }, [step])
  return step > 0 ? <World {...props} step={step} /> : null
}

function World({ storyRef, freeRef, compact, onReady, onCut, step }: MissionSceneProps & { step: number }) {
  const world = useMemo(() => new MissionWorld(compact), [compact])
  const { gl, scene } = useThree()
  const farm = useRef<THREE.Group>(null)
  const block = useRef<THREE.Group>(null)
  const home = useRef<THREE.Group>(null)
  const van = useRef<THREE.Group>(null)
  const state = useRef({ shown: -1, frames: 0, cut: 0, ready: false, shaders: 'none' as 'none' | 'compiling' | 'done' })

  useEffect(() => world.light(gl, scene), [gl, scene, world])

  useFrame(({ camera, clock, size }, delta) => {
    // Отраженията променят шейдърите — подготовката започва чак когато ги има.
    if (!scene.environment || step < STEPS) return world.hold(scene)
    const st = state.current
    // Докато видеокартата компилира шейдърите на заден план, сцената не се рисува и страницата не блокира.
    if (st.shaders === 'compiling') return
    const goal = storyRef.current ?? 0
    if (st.shown < 0) st.shown = goal

    const gap = goal - st.shown
    if (st.cut === 0 && Math.abs(gap) > 1.35) {
      // Скок през няколко сцени: вместо да прелитаме през стените, кадърът угасва и се появява на място.
      st.cut = 0.0001
      onCut(true)
    }
    if (st.cut > 0) {
      st.cut += delta
      if (st.cut > 0.26) {
        st.shown = goal
        st.cut = 0
        onCut(false)
      }
    } else {
      st.shown += gap * (1 - Math.exp(-delta * 5.5))
    }

    if (van.current) {
      const place = st.shown < 3.4 ? VAN_ARRIVAL : VAN_FINAL
      van.current.position.set(...place.at)
      van.current.rotation.y = place.ry
      van.current.visible = st.shown < 1 || st.shown > 5
    }
    world.update(st.shown, clock.elapsedTime, camera as THREE.PerspectiveCamera, scene, size.width, size.height, freeRef.current?.[Math.round(st.shown)] ?? FULL, {
      farm: farm.current,
      block: block.current,
      home: home.current,
    })

    if (st.shaders === 'none') {
      st.shaders = 'compiling'
      world.prepare(gl, scene, camera, () => {
        st.shaders = 'done'
      })
      return
    }

    st.frames += 1
    // Първият кадър рисува всичко, за да няма насичане, когато средата се появи по-късно.
    if (st.frames <= 2) world.warm(scene)
    if (st.frames === 3) world.warmed()
    if (st.frames === 4 && !st.ready) {
      st.ready = true
      onReady()
    }
  })

  return (
    <>
      <primitive object={world.root} />
      <group ref={van}>
        {step > 1 && <ServiceVan compact={compact} />}
        {[1, -1].map((side) => (
          <mesh key={side} position={[side * VAN_LOGO.x, VAN_LOGO.y, VAN_LOGO.z]} rotation={[0, (side * Math.PI) / 2, 0]}>
            <planeGeometry args={[VAN_LOGO.size, VAN_LOGO.size]} />
            <meshStandardMaterial map={world.logo} transparent roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        ))}
      </group>
      <group ref={farm} position={[0, 0, SET_Z.farm]}>
        {step > 2 && <FarmSet compact={compact} />}
      </group>
      <group ref={block} position={[0, 0, SET_Z.block]}>
        {step > 3 && <BlockSet compact={compact} />}
      </group>
      <group ref={home} position={[0, 0, SET_Z.home]}>
        {step > 4 && <HomeSet compact={compact} />}
      </group>
    </>
  )
}

const CAMERA_START = { fov: 42, near: 0.08, far: 190, position: [0, 1.5, 6] as [number, number, number] }
const RESIZE = { scroll: false, debounce: { scroll: 0, resize: 0 } }
const GL = { antialias: true, alpha: false, powerPreference: 'high-performance' as const, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.95 }

/** memo: смяната на активната спирка в страницата не бива да пререндира платното. */
export default memo(function MissionScene(props: MissionSceneProps) {
  return (
    <Canvas
      className="mission__gl"
      dpr={[1, props.compact ? 1.4 : 1.6]}
      shadows={props.compact ? false : 'percentage'}
      frameloop={props.active ? 'always' : 'never'}
      camera={CAMERA_START}
      resize={RESIZE}
      gl={GL}
      onCreated={({ gl }) => {
        // Проверката за грешки чака всеки шейдър поотделно — нужна е само при разработка.
        gl.debug.checkShaderErrors = import.meta.env.DEV
        if (import.meta.env.DEV) (window as unknown as { __gl: THREE.WebGLRenderer }).__gl = gl
        // При „Спри анимацията“ платното се маха и контекстът се освобождава нарочно — това не е повреда.
        gl.domElement.addEventListener('webglcontextlost', () => {
          if (gl.domElement.isConnected) props.onLost()
        })
      }}
      aria-hidden="true"
    >
      <StagedWorld {...props} />
    </Canvas>
  )
})
