import type { BuiltPart } from './builder'
import { surfaces } from './surfaces'

/** Рисува построеното от buildParts: по един mesh за материал. */
export function Parts({ parts, castShadow = true, receiveShadow = true }: { parts: BuiltPart[]; castShadow?: boolean; receiveShadow?: boolean }) {
  const materials = surfaces()
  return (
    <>
      {parts.map(({ surface, geometry }) => {
        const solid = surface !== 'glow' && surface !== 'glass'
        return (
          <mesh
            key={surface}
            geometry={geometry}
            material={materials[surface]}
            castShadow={castShadow && solid}
            receiveShadow={receiveShadow && solid}
          />
        )
      })}
    </>
  )
}
