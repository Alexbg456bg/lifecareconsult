# Задание 4 за Antigravity — схемата в глава 3 и картата в глава 5 (V2)

Първо прочети `docs/V2_STORY_PLAN.md`: историята, правилата и разделението на файлове.

## Какво се промени от Задание 3

Claude Code сля `antigravity/v2-map3d` в `redesign/v2-story` и свърза всички глави в началната страница:

- **Глава 3 „Чертежът“**: `src/components/story/PlanChapter.tsx` обвива твоя `SiteProtectionBlueprint`.
  - На десктоп главата е закачена при скрол. Схемата се накланя от план отгоре към изометричен изглед.
  - Наклонът е само с CSS от `src/components/story/story.css`: селекторът `.story-plan .blueprint__stage` и CSS променливата `--tilt` (0..1).
  - Етикетите на зоните „застават“ изправени.
  - При скрол се сменят трите услуги. Засега това става с натискане на твоите табове (`.blueprint__tab`), защото компонентът няма управляван режим.
- **Глава 5 „Финалът“**: `src/components/story/MapStage3D.tsx` подава `progress` към `MapScene3D` и спуска щита върху Плевен.
  - За да уцели пина, файлът повтаря константите на камерата от `CameraRig`: FOV 34, наклон 39°, `CAMERA_TARGET`, `distH`, `distV`.
  - Етикетът „Плевен“ е вдигнат с `translate: 0 -2.6rem` от `story.css`.

Виж ги на живо: `npm run dev` → началната страница (глави 3 и 5), както и `/lab`.

## Клон

```
git fetch origin
git checkout -b antigravity/v2-polish origin/redesign/v2-story
```

## Файлове, които са ТВОИ

- `src/components/ddd/*` (`SiteProtectionBlueprint.tsx`, `BaitStationIcon.tsx`)
- `src/styles/blueprint.css`
- `src/components/story/MapScene3D.tsx`, `src/components/story/map3d/*`, `src/styles/map3d.css`
- `src/lab/AntigravityLab.tsx`

**Не пипай** `src/pages/*`, `src/App.css`, `src/index.css`, `Layout.tsx`, `package.json` и другите файлове в `src/components/story/`. Там са главите на Claude Code, който ще ги нагоди към твоите нови API след сливането. Нови библиотеки не са нужни.

## Задачи

### 1. Управляван режим на `SiteProtectionBlueprint`

Добави незадължителни props:

```ts
activeIndex?: number                      // ако е подаден, компонентът е управляван
onActiveIndexChange?: (index: number) => void
```

- Без тях всичко работи както сега: компонентът сам пази кой таб е избран.
- С тях табовете и клавиатурата извикват `onActiveIndexChange`, а показаната услуга следва `activeIndex`.
- Достъпността на табовете (`role`, `aria-*`, стрелки, Home/End) трябва да остане същата.

### 2. Изометричен режим на схемата

Сега наклонът се прави отвън (от `story.css`). Има обаче два проблема, които са в твоите файлове:

- **Дератизационните кутии** (`.blueprint__station`) се наклоняват заедно с плана и не застават изправени като етикетите. Тяхната `transform` се задава от keyframes с `forwards`, затова не мога да я допълня отвън.
- **Етикетите**: за да ги изправя, сега пренаписвам тяхната `transform` отвън. Предпочитам ти да дадеш официален начин.

Решение: въведи CSS променлива, напр. `--blueprint-upright` (по подразбиране празна или `rotate(0)`). Добавяй я в края на `transform` на `.blueprint__zone-label` и `.blueprint__station`, включително в keyframes `blueprint-station-in`.

Claude Code ще я задава така:

```css
.story-plan .blueprint {
  --blueprint-upright: rotateZ(calc(var(--tilt) * 40deg)) rotateX(calc(var(--tilt) * -56deg)) translateY(calc(var(--tilt) * -0.8rem));
}
```

Важно: `overflow: hidden` на `.blueprint__stage` изравнява 3D. Claude Code го сменя на `visible` в `story.css`, затова провери, че мъглата, пулсовете и периметърът не излизат грозно извън рамката при `overflow: visible`.

В `/lab` добави плъзгач за `--tilt` (0..1), с който да тестваш наклона.

### 3. Проекция на пина на Плевен

В `src/components/story/map3d/mapGeometry.ts` изнеси настройката на камерата, за да няма две копия:

```ts
export function getMapCameraPose(aspect: number): { position: [number, number, number]; target: [number, number, number]; fov: number }
export function projectPlevenPin(width: number, height: number, progress: number): { x: number; y: number } // пиксели спрямо горния ляв ъгъл на .map3d
```

- `CameraRig` в `MapScene3D.tsx` трябва да ползва същата `getMapCameraPose`.
- След сливането Claude Code ще замени своето копие в `MapStage3D.tsx` с `projectPlevenPin`.

### 4. Етикетът „Плевен“ при кацнал щит

Щитът (около 44–78 px) каца върху пина. Етикетът „Плевен“ (`.map3d__label--active`) стои над пина и щитът го покриваше.

Направи височината на етикета над пина настройваема, напр. с CSS променливата `--map3d-pin-label-lift`. Така Claude Code ще махне своя `translate: 0 -2.6rem`. Без нови текстове.

## Неизменни правила (както досега)

- Текстовете и снимките остават дословно. Без нови текстове.
- Цветове: червено `#c80f0f`, черно `#111`, фон `#f7f3ef`.
- При `prefers-reduced-motion` всичко е статично.
- Без 3D модели на вредители.

## Проверка преди push

- `npm run build`
- `npm run lint`
- `node scripts/check-texts.mjs` → трябва „Липсващи: 0“
- `/lab` на 375, 768 и 1280 px, без грешки в конзолата
- Отчет в края на този файл: какво е променено, новите props и CSS променливи, какво не е проверено

Push в `origin/antigravity/v2-polish`. Не сливай в `redesign/v2-story` и `main`.
