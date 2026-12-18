import type { Vec2 } from '../types/models';

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a: Vec2, k: number): Vec2 {
  return { x: a.x * k, y: a.y * k };
}

export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  const clamped = Math.max(0, Math.min(1, t));
  return { x: a.x + (b.x - a.x) * clamped, y: a.y + (b.y - a.y) * clamped };
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Поворачивает локальное смещение на угол (градусы) вокруг (0,0) */
export function rotatePoint(local: Vec2, rotationDeg: number): Vec2 {
  const rad = degToRad(rotationDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: local.x * cos - local.y * sin,
    y: local.x * sin + local.y * cos,
  };
}

/** Мировая позиция точки = position родителя + поворот(localOffset) */
export function worldPosition(parentPosition: Vec2, parentRotation: number, localOffset: Vec2): Vec2 {
  return add(parentPosition, rotatePoint(localOffset, parentRotation));
}

/** Проверка: точка (world) находится в кольцевой зоне охвата робота [reachMin, reachMax] */
export function isInReach(point: Vec2, robotCenter: Vec2, reachMin: number, reachMax: number): boolean {
  const d = distance(point, robotCenter);
  return d >= reachMin && d <= reachMax;
}

export function snapToGrid(value: number, gridSize: number): number {
  if (gridSize <= 0) return value;
  return Math.round(value / gridSize) * gridSize;
}

export function snapPointToGrid(p: Vec2, gridSize: number): Vec2 {
  return { x: snapToGrid(p.x, gridSize), y: snapToGrid(p.y, gridSize) };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}
