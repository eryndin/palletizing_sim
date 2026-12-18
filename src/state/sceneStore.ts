import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type {
  SceneObject,
  SceneObjectType,
  ScenePoint,
  PointType,
  Vec2,
  ConveyorObject,
  PalletObject,
  RobotObject,
  ObstacleObject,
} from '../types/models';

export type SelectedEntity =
  | { kind: 'object'; id: string }
  | { kind: 'point'; id: string }
  | { kind: 'flowNode'; id: string }
  | null;

interface SceneState {
  objects: Record<string, SceneObject>;
  points: Record<string, ScenePoint>;
  objectOrder: string[]; // порядок отрисовки/добавления
  selected: SelectedEntity;
  showReachZones: boolean;
  gridSize: number;
  snapEnabled: boolean;

  addObject: (type: SceneObjectType, atPosition?: Vec2) => string;
  updateObject: (id: string, patch: Partial<SceneObject>) => void;
  removeObject: (id: string) => void;
  duplicateObject: (id: string) => void;

  addPoint: (parentObjectId: string, type: PointType, localOffset?: Vec2, label?: string) => string;
  updatePoint: (id: string, patch: Partial<ScenePoint>) => void;
  removePoint: (id: string) => void;

  select: (entity: SelectedEntity) => void;
  toggleReachZones: () => void;
  setGridSize: (size: number) => void;
  toggleSnap: () => void;

  pointsOf: (objectId: string) => ScenePoint[];

  loadScene: (data: { objects: Record<string, SceneObject>; points: Record<string, ScenePoint>; objectOrder: string[] }) => void;
  resetScene: () => void;
}

let objCounters: Record<SceneObjectType, number> = {
  conveyor: 0,
  pallet: 0,
  robot: 0,
  obstacle: 0,
};

function nextName(type: SceneObjectType): string {
  objCounters[type] += 1;
  const labels: Record<SceneObjectType, string> = {
    conveyor: 'Конвейер',
    pallet: 'Палета',
    robot: 'Робот',
    obstacle: 'Препятствие',
  };
  return `${labels[type]} ${objCounters[type]}`;
}

function createDefaultObject(type: SceneObjectType, id: string, position: Vec2): SceneObject {
  const base = { id, name: nextName(type), position, rotation: 0 };
  switch (type) {
    case 'conveyor':
      return { ...base, type: 'conveyor', length: 200, width: 60, color: '#64748b' } as ConveyorObject;
    case 'pallet':
      return { ...base, type: 'pallet', width: 120, depth: 120, color: '#a16207' } as PalletObject;
    case 'robot':
      return {
        ...base,
        type: 'robot',
        reachMin: 0,
        reachMax: 250,
        cycleTimeSec: 1.5,
        speedMps: 1.2,
        color: '#2563eb',
      } as RobotObject;
    case 'obstacle':
      return { ...base, type: 'obstacle', width: 60, height: 60, color: '#ef4444' } as ObstacleObject;
  }
}

export const useSceneStore = create<SceneState>((set, get) => ({
  objects: {},
  points: {},
  objectOrder: [],
  selected: null,
  showReachZones: true,
  gridSize: 20,
  snapEnabled: true,

  addObject: (type, atPosition) => {
    const id = nanoid();
    const position = atPosition ?? { x: 400, y: 300 };
    const obj = createDefaultObject(type, id, position);
    set((s) => ({
      objects: { ...s.objects, [id]: obj },
      objectOrder: [...s.objectOrder, id],
    }));

    // Дефолтные точки
    if (type === 'conveyor') {
      const conv = obj as ConveyorObject;
      get().addPoint(id, 'pick', { x: conv.length / 2, y: 0 }, 'Pick');
    } else if (type === 'pallet') {
      get().addPoint(id, 'place', { x: 0, y: 0 }, 'Place');
    }

    set(() => ({ selected: { kind: 'object', id } }));
    return id;
  },

  updateObject: (id, patch) => {
    set((s) => {
      if (!s.objects[id]) return s;
      return { objects: { ...s.objects, [id]: { ...s.objects[id], ...patch } as SceneObject } };
    });
  },

  removeObject: (id) => {
    set((s) => {
      const { [id]: _removed, ...restObjects } = s.objects;
      const pointsToRemove = Object.values(s.points).filter((p) => p.parentObjectId === id);
      const pointIds = new Set(pointsToRemove.map((p) => p.id));
      const restPoints = Object.fromEntries(
        Object.entries(s.points).filter(([pid]) => !pointIds.has(pid))
      );
      return {
        objects: restObjects,
        points: restPoints,
        objectOrder: s.objectOrder.filter((oid) => oid !== id),
        selected: s.selected && s.selected.kind !== 'point' && s.selected.id === id ? null : s.selected,
      };
    });
  },

  duplicateObject: (id) => {
    const s = get();
    const src = s.objects[id];
    if (!src) return;
    const newId = nanoid();
    const copy: SceneObject = {
      ...src,
      id: newId,
      name: `${src.name} копия`,
      position: { x: src.position.x + 30, y: src.position.y + 30 },
    };
    set((st) => ({
      objects: { ...st.objects, [newId]: copy },
      objectOrder: [...st.objectOrder, newId],
    }));
    // копируем точки
    Object.values(s.points)
      .filter((p) => p.parentObjectId === id)
      .forEach((p) => {
        get().addPoint(newId, p.type, p.localOffset, p.label);
      });
    set(() => ({ selected: { kind: 'object', id: newId } }));
  },

  addPoint: (parentObjectId, type, localOffset = { x: 0, y: 0 }, label) => {
    const id = nanoid();
    const existingCount = Object.values(get().points).filter((p) => p.parentObjectId === parentObjectId).length;
    const point: ScenePoint = {
      id,
      parentObjectId,
      localOffset,
      type,
      label: label ?? `${type === 'pick' ? 'Pick' : 'Place'}${existingCount > 0 ? existingCount + 1 : ''}`,
    };
    set((s) => ({ points: { ...s.points, [id]: point } }));
    return id;
  },

  updatePoint: (id, patch) => {
    set((s) => {
      if (!s.points[id]) return s;
      return { points: { ...s.points, [id]: { ...s.points[id], ...patch } } };
    });
  },

  removePoint: (id) => {
    set((s) => {
      const { [id]: _removed, ...rest } = s.points;
      return {
        points: rest,
        selected: s.selected?.kind === 'point' && s.selected.id === id ? null : s.selected,
      };
    });
  },

  select: (entity) => set({ selected: entity }),
  toggleReachZones: () => set((s) => ({ showReachZones: !s.showReachZones })),
  setGridSize: (size) => set({ gridSize: Math.max(2, size) }),
  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),

  pointsOf: (objectId) => Object.values(get().points).filter((p) => p.parentObjectId === objectId),

  loadScene: (data) => set({ objects: data.objects, points: data.points, objectOrder: data.objectOrder, selected: null }),
  resetScene: () => {
    objCounters = { conveyor: 0, pallet: 0, robot: 0, obstacle: 0 };
    set({ objects: {}, points: {}, objectOrder: [], selected: null });
  },
}));
