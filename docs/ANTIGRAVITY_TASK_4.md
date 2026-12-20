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

---

## Отчет на Antigravity

Клон: `antigravity/v2-polish` (създаден от `origin/redesign/v2-story`, commit `7d034bb`).  
Променени файлове (само разрешените):
- `src/components/ddd/SiteProtectionBlueprint.tsx`
- `src/styles/blueprint.css`
- `src/components/story/map3d/mapGeometry.ts`
- `src/components/story/MapScene3D.tsx`
- `src/styles/map3d.css`
- `src/lab/AntigravityLab.tsx`
- `docs/ANTIGRAVITY_TASK_4.md` (този отчет)

### Какво е променено и новите API

1. **Управляван режим на `SiteProtectionBlueprint` (`src/components/ddd/SiteProtectionBlueprint.tsx`):**
   - Нови незадължителни props:
     - `activeIndex?: number` — ако е подаден, компонентът е управляван отвън;
     - `onActiveIndexChange?: (index: number) => void` — извиква се при избор с мишка или клавиатура (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`Home`/`End`).
   - Без тях компонентът запазва вътрешното си състояние както досега. Всички `role`, `aria-*` и фокус поведения са запазени.

2. **Изометричен режим на схемата (`src/styles/blueprint.css`):**
   - Въведена е наследима CSS променлива **`--blueprint-upright`** (без дефолт върху `.blueprint`, за да не засенчва родителски селектори като `.story-plan`; използва fallback `var(--blueprint-upright, rotate(0deg))`).
   - Добавена е в края на `transform` на `.blueprint__zone-label`, `.blueprint__station`, в `@keyframes blueprint-station-in` (`0%` и `100%`) и в `@media (prefers-reduced-motion: reduce)`.
   - Добавен е `transform-style: preserve-3d` на `.blueprint__labels` и `.blueprint__stations`.
   - Потвърдено при `overflow: visible`: мъглата, пулсовете и периметърът остават вътре в `<svg viewBox="0 0 680 420">` и не излизат извън рамката.

3. **Един източник на камерата и проекцията на пина (`src/components/story/map3d/mapGeometry.ts` + `MapScene3D.tsx`):**
   - Експортирани константи: `MAP_CAMERA_FOV`, `MAP_CAMERA_ELEVATION_RAD`, `MAP_CAMERA_TARGET`.
   - Експортирани функции:
     - `getMapCameraPose(aspect: number): { position: [number, number, number]; target: [number, number, number]; fov: number }`
     - `projectPlevenPin(width: number, height: number, progress: number): { x: number; y: number }` *(използва предварително заделена камера/вектор без алокации на кадър)*
   - `CameraRig` в `MapScene3D.tsx` вече ползва директно `getMapCameraPose(aspect)` — няма дублирани константи.

4. **Настройваема височина на етикета „Плевен“ (`src/styles/map3d.css`):**
   - Въведена е наследима CSS променлива **`--map3d-pin-label-lift`** (без дефолт върху `.map3d`, за да работи както върху `.map3d`, така и върху родител като `.story-map`).
   - `.map3d__label--active` прилага `translate: 0 calc(-1 * var(--map3d-pin-label-lift, 0px));` (при неподадена стойност — `0px`).

5. **Dev тестова страница (`src/lab/AntigravityLab.tsx`):**
   - Добавени са плъзгач и бутони за `--tilt` (`0 / 0.5 / 1`), контроли за управлявания `activeIndex`, плъзгач за `--map3d-pin-label-lift` (`0..4rem`), живо отчитане на `projectPlevenPin` и `.lab-plan .blueprint.reveal { opacity: 1; transform: none; }` (заради `React.lazy` в `/lab`).

### Проверки
- `npm run build` (`tsc -b && vite build`) — **минава без грешки**.
- `npm run lint` (`eslint .`) — **минава без грешки и предупреждения**.
- `node scripts/check-texts.mjs` — **`Проверени фрагменти: 211 | Липсващи: 0`**, `Файлове в public: 21 | Променени: няма`.
- **Визуална проверка в `/lab` на `1280×800`, `768×1024` и `375×812 px` (и кратък read-only преглед на `/`):**
  - **0 конзолни грешки** навсякъде и **0 хоризонтален скрол**.
  - `--map3d-pin-label-lift` (`0 → 2.6rem`) мести етикета „Плевен“ с точно `-41.6 px` (`-2.6rem`) нагоре.
  - При `tilt = 1` (`1280 px`) и `tilt = 0.7` (`375 px`) с `overflow: visible` всички 5 етикета и всички 6 дератизационни кутии стоят **изправени** спрямо екрана; при `tilt = 0` изгледът е плосък.
  - Управляваният режим и клавиатурната навигация (`Home`/`End`/`ArrowLeft`/`ArrowRight`) синхронизират точно `activeIndex`.

### Какво не е проверено
- Интеграцията на `story.css` и `MapStage3D.tsx` с новите променливи/функции не е променяна (те са в обхвата на Claude Code) — след сливането Claude Code може да махне кликането върху `.blueprint__tab`, дублираната камера в `MapStage3D.tsx` и `translate: 0 -2.6rem` в `story.css`.

