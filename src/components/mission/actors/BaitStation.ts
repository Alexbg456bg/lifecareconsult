import * as THREE from 'three'

import { buildParts } from '../kit/builder'
import { surfaces } from '../kit/surfaces'

/** Заключваща се дератизационна кутия: корпус с входове, капак на панти и ключалка. Гледа към +Z. */
export class BaitStation {
  readonly root = new THREE.Group()
  private lid = new THREE.Group()
  private key = new THREE.Group()

  constructor(shadows: boolean) {
    this.root.scale.setScalar(1.18)
    const add = (parent: THREE.Object3D, parts: ReturnType<typeof buildParts>) => {
      for (const { surface, geometry } of parts) {
        const mesh = new THREE.Mesh(geometry, surfaces()[surface])
        mesh.castShadow = mesh.receiveShadow = shadows
        parent.add(mesh)
      }
    }
    add(
      this.root,
      buildParts((b) => {
        const c = '#1d1b1a'
        b.box(0.42, 0.012, 0.26, { color: c, round: 0.005, surface: 'gloss' })
        b.box(0.42, 0.115, 0.014, { at: [0, 0, 0.123], color: c, round: 0.006, surface: 'gloss' })
        b.box(0.42, 0.13, 0.014, { at: [0, 0, -0.123], color: c, round: 0.006, surface: 'gloss' })
        for (const s of [-1, 1]) {
          b.extrude([[-0.12, 0], [0.12, 0], [0.12, 0.115], [-0.12, 0.13]], 0.014, {
            at: [s * 0.203, 0, 0],
            rot: [0, s * (Math.PI / 2), 0],
            color: c,
            surface: 'gloss',
            holes: [[[-0.035, 0.012], [0.035, 0.012], [0.035, 0.07], [-0.035, 0.07]]],
          })
          b.box(0.012, 0.1, 0.15, { at: [s * 0.1, 0.01, -0.03], color: '#2b2827' })
        }
        // Предупредителен червен етикет отпред
        b.box(0.11, 0.05, 0.004, { at: [0, 0.032, 0.131], color: '#c80f0f', ao: 0 })
        b.box(0.078, 0.007, 0.002, { at: [0, 0.06, 0.1335], color: '#f7f3ef', ao: 0 })
        b.box(0.056, 0.007, 0.002, { at: [0, 0.046, 0.1335], color: '#f7f3ef', ao: 0 })
      }),
    )
    this.lid.position.set(0, 0.126, -0.125)
    add(
      this.lid,
      buildParts((b) => {
        b.box(0.436, 0.022, 0.275, { at: [0, 0, 0.13], rot: [0.045, 0, 0], round: 0.01, color: '#262322', surface: 'gloss' })
        b.box(0.3, 0.008, 0.16, { at: [0, 0.018, 0.12], rot: [0.045, 0, 0], round: 0.004, color: '#1a1817', surface: 'gloss' })
        b.cylinder(0.017, 0.017, 0.012, { at: [0, 0.007, 0.235], color: '#c9c2b8', surface: 'metal' })
      }),
    )
    this.root.add(this.lid)
    this.key.position.set(0, 0.03, 0.235)
    add(
      this.key,
      buildParts((b) => {
        b.box(0.008, 0.05, 0.008, { color: '#d9b45a', surface: 'metal', ao: 0 })
        b.add(new THREE.TorusGeometry(0.018, 0.005, 6, 16), { at: [0, 0.066, 0], color: '#d9b45a', surface: 'metal', ao: 0 })
      }),
    )
    this.lid.add(this.key)
  }

  /** open: 1 = отворен капак; lock: 0..1 завъртане на ключа; след 1 ключът се прибира. */
  update(open: number, lock: number) {
    this.lid.rotation.x = -open * 1.35
    this.key.visible = lock > 0 && lock < 1
    this.key.rotation.y = lock * Math.PI
  }
}
