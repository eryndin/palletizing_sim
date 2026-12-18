// ---- Geometry ----

export type Vec2 = { x: number; y: number };

// ---- Scene objects ----

export type SceneObjectType = 'conveyor' | 'pallet' | 'robot' | 'obstacle';

export interface SceneObjectBase {
  id: string;
  type: SceneObjectType;
  name: string;
  position: Vec2; // центр объекта
  rotation: number; // градусы
  color?: string;
}

export interface ConveyorObject extends SceneObjectBase {
  type: 'conveyor';
  length: number;
  width: number;
}

export interface PalletObject extends SceneObjectBase {
  type: 'pallet';
  width: number;
  depth: number;
}

export interface RobotObject extends SceneObjectBase {
  type: 'robot';
  reachMin: number; // внутренний радиус мёртвой зоны (можно 0)
  reachMax: number; // внешний радиус охвата
  cycleTimeSec: number; // время одного цикла pick или place
  speedMps: number; // условная "скорость" перемещения груза, м/с
}

export interface ObstacleObject extends SceneObjectBase {
  type: 'obstacle';
  width: number;
  height: number;
}

export type SceneObject = ConveyorObject | PalletObject | RobotObject | ObstacleObject;

export type PointType = 'pick' | 'place';

export interface ScenePoint {
  id: string;
  parentObjectId: string; // точка двигается вместе с родительским объектом
  localOffset: Vec2; // смещение относительно position родителя (до поворота)
  type: PointType;
  label: string;
}

// ---- Process Flow ----

export type FlowNodeType = 'pick' | 'place' | 'delay';

export interface FlowNodeData {
  label: string;
  nodeType: FlowNodeType;
  pointId?: string; // ссылка на ScenePoint, для pick/place
  durationSec?: number; // для delay, либо override для pick/place
  [key: string]: unknown;
}

export interface FlowGroup {
  id: string;
  name: string; // например "Pallet", "Sheet", "Products", либо своё
  color: string;
  nodeIds: string[];
  edgeIds: string[];
}

// Узлы/рёбра хранятся в формате, совместимом с @xyflow/react (Node<FlowNodeData>, Edge)
// см. src/state/flowStore.ts

// ---- Simulation ----

export interface SimulationConfig {
  runTimeSec: number;
  warmUpTimeSec: number;
  repeat: boolean;
  speedMultiplier: number;
  infiniteRunTime: boolean;
  mode: 'real' | 'virtual';
}

export type SimulationIssueLevel = 'error' | 'warning';

export interface SimulationIssue {
  level: SimulationIssueLevel;
  message: string;
  relatedId: string; // id точки/узла/объекта
}

export interface RobotStats {
  robotId: string;
  busyTimeSec: number;
  utilizationPct: number;
}

export interface GroupStats {
  groupId: string;
  completedCycles: number;
  averageCycleTimeSec: number;
}

export interface SimulationStats {
  robotStats: RobotStats[];
  groupStats: GroupStats[];
}

// ---- Active transit (для рендера движущегося груза) ----

export interface ActiveTransit {
  groupId: string;
  fromPointId: string;
  toPointId: string;
  fromPos: Vec2;
  toPos: Vec2;
  startTime: number;
  endTime: number;
  color: string;
}

export interface SimulationFrame {
  time: number;
  transits: ActiveTransit[];
  issues: SimulationIssue[];
}
