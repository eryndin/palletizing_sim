import { useEffect, useRef, useState, useCallback } from 'react';
import { Stage, Layer, Line as KLine, Circle as KCircle } from 'react-konva';
import type Konva from 'konva';
import { useSceneStore } from '../state/sceneStore';
import Conveyor from './objects/Conveyor';
import Pallet from './objects/Pallet';
import Robot from './objects/Robot';
import Obstacle from './objects/Obstacle';
import PointMarker from './objects/PointMarker';
import type { ConveyorObject, PalletObject, RobotObject, ObstacleObject } from '../types/models';
import { useSimulationOverlay } from '../simulation/useSimulationOverlay';
import { Plus } from 'lucide-react';

const GRID_EXTENT = 4000;

interface ContextMenuState {
  visible: boolean;
  screenX: number;
  screenY: number;
  objectId: string | null;
}

export default function SceneCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [stageScale, setStageScale] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [menu, setMenu] = useState<ContextMenuState>({ visible: false, screenX: 0, screenY: 0, objectId: null });

  const objects = useSceneStore((s) => s.objects);
  const objectOrder = useSceneStore((s) => s.objectOrder);
  const points = useSceneStore((s) => s.points);
  const selected = useSceneStore((s) => s.selected);
  const select = useSceneStore((s) => s.select);
  const gridSize = useSceneStore((s) => s.gridSize);
  const removeObject = useSceneStore((s) => s.removeObject);
  const removePoint = useSceneStore((s) => s.removePoint);
  const addPoint = useSceneStore((s) => s.addPoint);

  const { transits, issueIds } = useSimulationOverlay();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(true);
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        const target = document.activeElement;
        const isTyping = target && ['INPUT', 'TEXTAREA'].includes(target.tagName);
        if (isTyping) return;
        if (selected.kind === 'object') removeObject(selected.id);
        if (selected.kind === 'point') removePoint(selected.id);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [selected, removeObject, removePoint]);

  const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const scaleBy = 1.08;
    const oldScale = stageScale;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const mousePointTo = {
      x: (pointer.x - stagePos.x) / oldScale,
      y: (pointer.y - stagePos.y) / oldScale,
    };
    const direction = e.evt.deltaY > 0 ? -1 : 1;
    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clamped = Math.max(0.15, Math.min(4, newScale));
    setStageScale(clamped);
    setStagePos({
      x: pointer.x - mousePointTo.x * clamped,
      y: pointer.y - mousePointTo.y * clamped,
    });
  }, [stageScale, stagePos]);

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (e.evt.button === 1) {
      e.evt.preventDefault();
      stageRef.current?.startDrag();
    }
    setMenu((m) => ({ ...m, visible: false }));
  };

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (e.target === e.target.getStage()) {
      select(null);
    }
  };

  const gridLines = [];
  for (let x = -GRID_EXTENT; x <= GRID_EXTENT; x += gridSize) {
    gridLines.push(
      <KLine key={`v${x}`} points={[x, -GRID_EXTENT, x, GRID_EXTENT]} stroke="#e2e8f0" strokeWidth={x % (gridSize * 5) === 0 ? 1 : 0.5} listening={false} />
    );
  }
  for (let y = -GRID_EXTENT; y <= GRID_EXTENT; y += gridSize) {
    gridLines.push(
      <KLine key={`h${y}`} points={[-GRID_EXTENT, y, GRID_EXTENT, y]} stroke="#e2e8f0" strokeWidth={y % (gridSize * 5) === 0 ? 1 : 0.5} listening={false} />
    );
  }

  const renderObject = (id: string) => {
    const obj = objects[id];
    if (!obj) return null;
    const isSelected = selected?.kind === 'object' && selected.id === id;
    const onContextMenu = (e: Konva.KonvaEventObject<PointerEvent>) => {
      const stage = stageRef.current;
      const containerRect = stage?.container().getBoundingClientRect();
      setMenu({
        visible: true,
        screenX: (containerRect?.left ?? 0) + (e.evt.clientX - (containerRect?.left ?? 0)),
        screenY: (containerRect?.top ?? 0) + (e.evt.clientY - (containerRect?.top ?? 0)),
        objectId: id,
      });
    };
    switch (obj.type) {
      case 'conveyor':
        return <Conveyor key={id} object={obj as ConveyorObject} selected={isSelected} onContextMenu={onContextMenu} />;
      case 'pallet':
        return <Pallet key={id} object={obj as PalletObject} selected={isSelected} onContextMenu={onContextMenu} />;
      case 'robot':
        return <Robot key={id} object={obj as RobotObject} selected={isSelected} onContextMenu={onContextMenu} />;
      case 'obstacle':
        return <Obstacle key={id} object={obj as ObstacleObject} selected={isSelected} onContextMenu={onContextMenu} />;
      default:
        return null;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-slate-100 overflow-hidden" onContextMenu={(e) => e.preventDefault()}>
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={stageScale}
        scaleY={stageScale}
        x={stagePos.x}
        y={stagePos.y}
        draggable={spacePressed}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) setStagePos({ x: e.target.x(), y: e.target.y() });
        }}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <Layer>{gridLines}</Layer>
        <Layer>
          {objectOrder.map(renderObject)}
          {Object.values(points).map((p) => {
            const parent = objects[p.parentObjectId];
            if (!parent) return null;
            const isSelected = selected?.kind === 'point' && selected.id === p.id;
            const hasError = issueIds.has(p.id);
            return <PointMarker key={p.id} point={p} parent={parent} selected={isSelected} hasError={hasError} />;
          })}
        </Layer>
        <Layer listening={false}>
          {transits.map((t, i) => (
            <KLine key={i} points={[t.fromPos.x, t.fromPos.y, t.toPos.x, t.toPos.y]} stroke="#22c55e" strokeWidth={2} dash={[6, 4]} opacity={0.8} />
          ))}
          {transits.map((t, i) => {
            const progress = Math.max(0, Math.min(1, t.progress));
            const x = t.fromPos.x + (t.toPos.x - t.fromPos.x) * progress;
            const y = t.fromPos.y + (t.toPos.y - t.fromPos.y) * progress;
            return <KCircle key={`load-${i}`} x={x} y={y} radius={9} fill={t.color} stroke="#14532d" strokeWidth={1.5} />;
          })}
        </Layer>
      </Stage>

      {menu.visible && menu.objectId && (
        <div
          className="absolute z-50 bg-white rounded-md shadow-lg border border-slate-200 text-sm py-1 min-w-[180px]"
          style={{ left: menu.screenX, top: menu.screenY }}
          onMouseLeave={() => setMenu((m) => ({ ...m, visible: false }))}
        >
          <button
            className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center gap-2"
            onClick={() => {
              addPoint(menu.objectId!, 'pick');
              setMenu((m) => ({ ...m, visible: false }));
            }}
          >
            <Plus size={14} /> Добавить точку Pick
          </button>
          <button
            className="w-full text-left px-3 py-1.5 hover:bg-slate-100 flex items-center gap-2"
            onClick={() => {
              addPoint(menu.objectId!, 'place');
              setMenu((m) => ({ ...m, visible: false }));
            }}
          >
            <Plus size={14} /> Добавить точку Place
          </button>
        </div>
      )}

      <div className="absolute bottom-2 right-2 bg-white/80 rounded px-2 py-1 text-xs text-slate-500 pointer-events-none">
        Zoom: {(stageScale * 100).toFixed(0)}% · Space+drag или средняя кнопка — панорама
      </div>
    </div>
  );
}
