import { Rect, Line } from 'react-konva';
import type { ConveyorObject } from '../../types/models';
import ObjectWrapper from './ObjectWrapper';

interface Props {
  object: ConveyorObject;
  selected: boolean;
  onContextMenu?: (e: import('konva/lib/Node').KonvaEventObject<PointerEvent>) => void;
}

export default function Conveyor({ object, selected, onContextMenu }: Props) {
  const { length, width, color } = object;
  const stripeCount = Math.max(2, Math.floor(length / 24));
  const stripes = Array.from({ length: stripeCount }, (_, i) => {
    const x = -length / 2 + (i + 0.5) * (length / stripeCount);
    return <Line key={i} points={[x, -width / 2 + 4, x, width / 2 - 4]} stroke="#334155" strokeWidth={1} opacity={0.4} listening={false} />;
  });

  return (
    <ObjectWrapper object={object} selected={selected} bboxWidth={length} bboxHeight={width} onContextMenu={onContextMenu}>
      <Rect
        x={-length / 2}
        y={-width / 2}
        width={length}
        height={width}
        fill={color ?? '#64748b'}
        stroke="#1e293b"
        strokeWidth={1}
        cornerRadius={4}
      />
      {stripes}
    </ObjectWrapper>
  );
}
