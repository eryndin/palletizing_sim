import { useState } from 'react';
import { Circle, Group, Label, Tag, Text } from 'react-konva';
import type Konva from 'konva';
import type { ScenePoint, SceneObject } from '../../types/models';
import { worldPosition, rotatePoint } from '../../utils/geometry';
import { useSceneStore } from '../../state/sceneStore';
import { useFlowStore } from '../../state/flowStore';

interface Props {
  point: ScenePoint;
  parent: SceneObject;
  selected: boolean;
  hasError: boolean;
}

export default function PointMarker({ point, parent, selected, hasError }: Props) {
  const [hovered, setHovered] = useState(false);
  const updatePoint = useSceneStore((s) => s.updatePoint);
  const select = useSceneStore((s) => s.select);
  const pointInUse = useFlowStore((s) => s.pointIdInUse(point.id));

  const world = worldPosition(parent.position, parent.rotation, point.localOffset);
  const fill = point.type === 'pick' ? '#38bdf8' : '#22d3ee';

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const newWorld = { x: e.target.x(), y: e.target.y() };
    const delta = { x: newWorld.x - parent.position.x, y: newWorld.y - parent.position.y };
    const local = rotatePoint(delta, -parent.rotation);
    updatePoint(point.id, { localOffset: local });
  };

  return (
    <Group>
      <Circle
        x={world.x}
        y={world.y}
        radius={selected ? 8 : 6}
        fill={hasError ? '#ef4444' : fill}
        stroke={selected ? '#1d4ed8' : '#0c4a6e'}
        strokeWidth={selected ? 2 : 1}
        shadowColor="#000"
        shadowOpacity={hovered ? 0.3 : 0}
        shadowBlur={6}
        draggable
        onDragMove={handleDragMove}
        onMouseEnter={(e) => {
          setHovered(true);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'pointer';
        }}
        onMouseLeave={(e) => {
          setHovered(false);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'default';
        }}
        onClick={(e) => {
          e.cancelBubble = true;
          select({ kind: 'point', id: point.id });
        }}
        onTap={(e) => {
          e.cancelBubble = true;
          select({ kind: 'point', id: point.id });
        }}
      />
      {!pointInUse && (
        <Circle x={world.x} y={world.y} radius={10} stroke="#f59e0b" strokeWidth={1} dash={[2, 2]} opacity={0.6} listening={false} />
      )}
      {(hovered || selected) && (
        <Label x={world.x + 10} y={world.y - 28} listening={false}>
          <Tag fill="#0f172a" opacity={0.85} cornerRadius={4} pointerDirection="down" pointerWidth={6} pointerHeight={6} />
          <Text text={point.label} fill="#fff" fontSize={12} padding={5} />
        </Label>
      )}
    </Group>
  );
}
