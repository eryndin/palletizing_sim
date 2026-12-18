# Palletizing Cell Simulator

2D-симулятор ячейки палетирования (вид сверху): редактор сцены (конвейеры, палеты,
роботы с зонами охвата, препятствия), редактор процесса (Pick/Place/Delay на базе
`@xyflow/react`), движок симуляции с очередью роботов и таймлайн-плеер.

## Запуск

Требуется Node.js 18+.

```bash
npm install
npm run dev
```

Откройте адрес, который выведет Vite (обычно http://localhost:5173).

## Сборка production-версии

```bash
npm run build
npm run preview
```

`npm run build` уже проверен в среде разработки и проходит без ошибок TypeScript.

## Структура проекта

```
src/
  types/models.ts          — модель данных (объекты сцены, точки, флоу, симуляция)
  utils/geometry.ts         — геометрические утилиты
  state/
    sceneStore.ts           — zustand-стор сцены (объекты, точки, выбор)
    flowStore.ts            — zustand-стор процесса (узлы/рёбра/группы, @xyflow/react)
    simulationStore.ts      — состояние плеера симуляции (play/pause/seek/config)
    projectIO.ts            — сериализация, save/load JSON, автосохранение в localStorage
  scene/
    SceneCanvas.tsx         — канвас сцены на react-konva (зум/пан/сетка/drag/rotate)
    SceneToolbar.tsx        — палитра добавления объектов
    PropertiesPanel.tsx     — панель свойств объекта/точки/шага процесса
    objects/                — компоненты Conveyor/Pallet/Robot/Obstacle/PointMarker
  flow/
    ProcessFlowEditor.tsx   — обёртка над @xyflow/react
    FlowGroupTabs.tsx       — вкладки групп процесса
    nodes/                  — узлы PickNode/PlaceNode/DelayNode
  simulation/
    simulationEngine.ts     — ядро расчёта переходов, очередь роботов, валидация
    useSimulationClock.ts   — requestAnimationFrame-плеер
    useSimulationOverlay.ts — связь движка со сценой (срез текущего времени)
  components/
    TopToolbar.tsx          — верхний тулбар (save/load/настройки)
    TimelineBar.tsx         — плеер таймлайна
    SimulationSettingsModal.tsx — модалка настроек симуляции
    StatsPanel.tsx          — статистика по роботам и группам
```

## Известные ограничения / что можно доработать дальше

- Статистика группы считается только для group-циклов без параллельных экземпляров
  одной группы (один продукт на группу за раз — соответствует ТЗ).
- Робот определяется для перехода между двумя точками как робот, чья зона охвата
  (кольцо `reachMin..reachMax`) включает ОБЕ точки одновременно; если такого робота
  нет — переход помечается как ошибка валидации (красным), движение не проигрывается.
- Bundle не разбит на чанки (единый JS ~850 KB) — для прод-деплоя стоит добавить
  `dynamic import()` для `@xyflow/react`, если это будет важно.
- Нет undo/redo.
- MiniMap в Process Flow Editor не подключён (можно добавить `<MiniMap />` из `@xyflow/react`).
