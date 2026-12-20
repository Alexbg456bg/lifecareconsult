/**
 * ЗАМЕСТИТЕЛ — съдържанието се изработва от Antigravity (Идея 17).
 *
 * Договор (не променяй без съгласуване с Claude Code):
 * - Показва се в HomePage, вътре в секция „Основни услуги“, под трите карти.
 *   Затова НЕ рендира собствено заглавие (h2) или eyebrow.
 * - Текстовете на табовете са само `services` (заглавие + текст) — без нови изречения.
 * - Единствените нови думи са етикетите на зоните, одобрени от собственика:
 *   „Кухня“, „Санитарно помещение“, „Склад“, „Двор“, „Мазе“.
 * - Стиловете са само в src/styles/blueprint.css, с префикс на класовете „blueprint“.
 */
export type BlueprintService = {
  title: string
  text: string
}

type SiteProtectionBlueprintProps = {
  services: BlueprintService[]
}

export function SiteProtectionBlueprint(props: SiteProtectionBlueprintProps) {
  void props
  return null
}
