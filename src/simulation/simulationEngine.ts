import type {
  SceneObject,
  ScenePoint,
  RobotObject,
  SimulationConfig,
  SimulationIssue,
  SimulationStats,
  ActiveTransit,
  Vec2,
} from '../types/models';
import type { FlowGroup } from '../types/models';
import type { FlowNode } from '../state/flowStore';
import type { Edge } from '@xyflow/react';
import { distance, isInReach, worldPosition } from '../utils/geometry';

export interface SceneSnapshot {
  objects: Record<string, SceneObject>;
  points: Record<string, ScenePoint>;
}

export interface FlowSnapshot {
  groups: Record<string, FlowGroup>;
  groupOrder: string[];
  orderedChainOf: (groupId: string) => FlowNode[];
  edgesInGroup: (groupId: string) => Edge[];
}

type MoveSegment = {
  type: 'move';
  nodeId: string;
  fromPointId: string;
  toPointId: string;
  robotId: string | null;
  duration: number; // travel + cycle time at destination (+ cycle time at origin if it's the first segment)
};

type DelaySegment = {
  type: 'delay';
  nodeId: string;
  duration: number;
};

type Segment = MoveSegment | DelaySegment;

export interface SimulationResult {
  transits: ActiveTransit[];
  issues: SimulationIssue[];
  stats: SimulationStats;
  horizonSec: number;
}

function findRobots(objects: Record<string, SceneObject>): RobotObject[] {
  return Object.values(objects).filter((o): o is RobotObject => o.type === 'robot');
}

function pointWorld(point: ScenePoint, objects: Record<string, SceneObject>): Vec2 | null {
  const parent = objects[point.parentObjectId];
  if (!parent) return null;
  return worldPosition(parent.position, parent.rotation, point.localOffset);
}

function robotCovering(robots: RobotObject[], pointA: Vec2, pointB: Vec2): RobotObject | null {
  for (const r of robots) {
    if (isInReach(pointA, r.position, r.reachMin, r.reachMax) && isInReach(pointB, r.position, r.reachMin, r.reachMax)) {
      return r;
    }
  }
  return null;
}

/** Строит шаблон сегментов для одной группы (стабилен между повторами цикла) */
function buildGroupSegments(
  chain: FlowNode[],
  scene: SceneSnapshot,
  robots: RobotObject[],
  issues: SimulationIssue[]
): Segment[] {
  const segments: Segment[] = [];
  let prevPointId: string | null = null;

  for (const node of chain) {
    const nodeType = node.data.nodeType;
    if (nodeType === 'delay') {
      segments.push({ type: 'delay', nodeId: node.id, duration: Math.max(0, node.data.durationSec ?? 0) });
      continue;
    }
    // pick / place
    const pointId = node.data.pointId;
    if (!pointId || !scene.points[pointId]) {
      issues.push({ level: 'error', message: `Узел "${node.data.label}" в группе без выбранной точки`, relatedId: node.id });
      prevPointId = null;
      continue;
    }
    const point = scene.points[pointId];
    const worldPos = pointWorld(point, scene.objects);
    if (!worldPos) {
      issues.push({ level: 'error', message: `Точка "${point.label}" потеряла родительский объект`, relatedId: point.id });
      prevPointId = null;
      continue;
    }

    if (prevPointId === null) {
      // первая точка цепочки — просто фиксируем, время цикла добавим при следующем переходе
      prevPointId = pointId;
      continue;
    }

    const prevPoint = scene.points[prevPointId];
    const prevWorld = prevPoint ? pointWorld(prevPoint, scene.objects) : null;
    if (!prevWorld) {
      prevPointId = pointId;
      continue;
    }

    const robot = robotCovering(robots, prevWorld, worldPos);
    if (!robot) {
      issues.push({
        level: 'error',
        message: `Нет робота, способного дотянуться одновременно до точек "${prevPoint?.label}" и "${point.label}"`,
        relatedId: node.id,
      });
      segments.push({ type: 'move', nodeId: node.id, fromPointId: prevPointId, toPointId: pointId, robotId: null, duration: 0 });
      prevPointId = pointId;
      continue;
    }

    const travelTime = distance(prevWorld, worldPos) / Math.max(0.0001, robot.speedMps);
    const isFirstMove = segments.every((s) => s.type !== 'move');
    const duration = travelTime + robot.cycleTimeSec + (isFirstMove ? robot.cycleTimeSec : 0);

    segments.push({ type: 'move', nodeId: node.id, fromPointId: prevPointId, toPointId: pointId, robotId: robot.id, duration });
    prevPointId = pointId;
  }

  return segments;
}

export function runSimulation(scene: SceneSnapshot, flow: FlowSnapshot, config: SimulationConfig): SimulationResult {
  const issues: SimulationIssue[] = [];
  const robots = findRobots(scene.objects);

  // проверка точек вне любой зоны охвата (общая валидация, не привязана к переходу)
  for (const point of Object.values(scene.points)) {
    const world = pointWorld(point, scene.objects);
    if (!world) continue;
    const covered = robots.some((r) => isInReach(world, r.position, r.reachMin, r.reachMax));
    if (!covered && robots.length > 0) {
      issues.push({ level: 'warning', message: `Точка "${point.label}" вне зоны охвата всех роботов`, relatedId: point.id });
    }
  }

  const horizonSec = config.infiniteRunTime ? 120 : config.runTimeSec;

  const groupTemplates: Record<string, { color: string; segments: Segment[] }> = {};
  for (const groupId of flow.groupOrder) {
    const group = flow.groups[groupId];
    const chain = flow.orderedChainOf(groupId);
    if (chain.length === 0) continue;
    const segments = buildGroupSegments(chain, scene, robots, issues);
    groupTemplates[groupId] = { color: group.color, segments };
  }

  const robotFreeAt: Record<string, number> = {};
  robots.forEach((r) => (robotFreeAt[r.id] = 0));

  const transits: ActiveTransit[] = [];
  const robotBusyTime: Record<string, number> = {};
  robots.forEach((r) => (robotBusyTime[r.id] = 0));
  const groupCycles: Record<string, number[]> = {};

  for (const groupId of Object.keys(groupTemplates)) {
    const { color, segments } = groupTemplates[groupId];
    if (segments.length === 0) continue;
    groupCycles[groupId] = [];
    let cursor = config.warmUpTimeSec;
    let guard = 0;
    while (cursor < horizonSec && guard < 2000) {
      guard += 1;
      const cycleStart = cursor;
      for (const seg of segments) {
        if (seg.type === 'delay') {
          cursor += seg.duration;
          continue;
        }
        if (!seg.robotId) {
          continue; // ошибка валидации уже зафиксирована, движение не проигрывается
        }
        const readyAt = cursor;
        const start = Math.max(readyAt, robotFreeAt[seg.robotId] ?? 0);
        const end = start + seg.duration;
        robotFreeAt[seg.robotId] = end;
        robotBusyTime[seg.robotId] = (robotBusyTime[seg.robotId] ?? 0) + seg.duration;
        cursor = end;

        const fromPoint = scene.points[seg.fromPointId];
        const toPoint = scene.points[seg.toPointId];
        const fromPos = fromPoint ? pointWorld(fromPoint, scene.objects) : null;
        const toPos = toPoint ? pointWorld(toPoint, scene.objects) : null;
        if (fromPos && toPos && start <= horizonSec) {
          transits.push({ groupId, fromPointId: seg.fromPointId, toPointId: seg.toPointId, fromPos, toPos, startTime: start, endTime: end, color });
        }
      }
      groupCycles[groupId].push(cursor - cycleStart);
      if (!config.repeat) break;
    }
  }

  const robotStats = robots.map((r) => ({
    robotId: r.id,
    busyTimeSec: robotBusyTime[r.id] ?? 0,
    utilizationPct: horizonSec > 0 ? Math.min(100, ((robotBusyTime[r.id] ?? 0) / horizonSec) * 100) : 0,
  }));

  const groupStats = Object.keys(groupTemplates).map((groupId) => {
    const cycles = groupCycles[groupId] ?? [];
    const avg = cycles.length > 0 ? cycles.reduce((a, b) => a + b, 0) / cycles.length : 0;
    return { groupId, completedCycles: cycles.length, averageCycleTimeSec: avg };
  });

  return { transits, issues, stats: { robotStats, groupStats }, horizonSec };
}

export function getActiveTransitsAtTime(transits: ActiveTransit[], t: number): ActiveTransit[] {
  return transits.filter((tr) => t >= tr.startTime && t <= tr.endTime);
}
