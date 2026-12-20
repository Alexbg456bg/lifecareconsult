import { useSyncExternalStore } from 'react'

/** Следи медийна заявка (напр. '(prefers-reduced-motion: reduce)') и пререндира при промяна. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
/** Телефон/таблет без мишка: без следене на курсора, по-малко частици. */
export const COARSE_POINTER_QUERY = '(hover: none), (pointer: coarse)'
