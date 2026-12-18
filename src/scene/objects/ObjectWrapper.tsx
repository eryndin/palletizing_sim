import React, { useRef } from 'react';
import { Group, Circle, Line } from 'react-konva';
import type Konva from 'konva';
import type { SceneObject, Vec2 } from '../../types/models';
import { useSceneStore } from '../../state/sceneStore';
import { snapPointToGrid, radToDeg } from '../../utils/geometry';

interface Props {
  object: SceneObject;
  selected: boolean;
  bboxWidth: number; // приблизительная ширина/высота для рамки выделения и ручки поворота
  bboxHeight: number;
  onContextMenu?: (e: Konva.KonvaEventObject<PointerEvent>) => void;
  children: React.ReactNode;
}

export default function ObjectWrapper({ object, selected, bboxWidth, bboxHeight, onContextMenu, children }: Props) {
  const updateObject = useSceneStore((s) => s.updateObject);
  const select = useSceneStore((s) => s.select);
  const gridSize = useSceneStore((s) => s.gridSize);
  const snapEnabled = useSceneStore((s) => s.snapEnabled);
  const groupRef = useRef<Konva.Group>(null);

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    let pos: Vec2 = { x: e.target.x(), y: e.target.y() };
    if (snapEnabled) pos = snapPointToGrid(pos, gridSize);
    updateObject(object.id, { position: pos });
  };

  const handleRotateDrag = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = groupRef.current;
    if (!node) return;
    const stage = node.getStage();
    if (!stage) return;
    const pointer = stage.getRelativePointerPosition();
    if (!pointer) return;
    const center = node.getAbsolutePosition();
    let angle = radToDeg(Math.atan2(pointer.y - center.y, pointer.x - center.x)) + 90;
    if ((e.evt as MouseEvent).shiftKey) {
      angle = Math.round(angle / 15) * 15;
    }
    updateObject(object.id, { rotation: angle });
  };

  const handleRadius = Math.max(bboxWidth, bboxHeight) / 2 + 24;

  return (
    <Group
      ref={groupRef}
      x={object.position.x}
      y={object.position.y}
      rotation={object.rotation}
      draggable
      onDragEnd={handleDragEnd}
      onClick={(e) => {
        e.cancelBubble = true;
        select({ kind: 'object', id: object.id });
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        select({ kind: 'object', id: object.id });
      }}
      onContextMenu={(e) => {
        e.evt.preventDefault();
        e.cancelBubble = true;
        select({ kind: 'object', id: object.id });
        onContextMenu?.(e);
      }}
    >
      {children}
      {selected && (
        <>
          <Line
            points={[
              -bboxWidth / 2, -bboxHeight / 2,
              bboxWidth / 2, -bboxHeight / 2,
              bboxWidth / 2, bboxHeight / 2,
              -bboxWidth / 2, bboxHeight / 2,
              -bboxWidth / 2, -bboxHeight / 2,
            ]}
            stroke="#2563eb"
            strokeWidth={1.5}
            dash={[4, 4]}
            listening={false}
          />
          <Line
            points={[0, -bboxHeight / 2, 0, -handleRadius]}
            stroke="#2563eb"
            strokeWidth={1.5}
            listening={false}
            rotation={0}
          />
          <Circle
            x={0}
            y={-handleRadius}
            radius={7}
            fill="#2563eb"
            stroke="#fff"
            strokeWidth={1.5}
            draggable
            onDragMove={handleRotateDrag}
            onDragEnd={(e) => {
              e.target.position({ x: 0, y: -handleRadius });
            }}
            onClick={(e) => (e.cancelBubble = true)}
          />
        </>
      )}
    </Group>
  );
}
