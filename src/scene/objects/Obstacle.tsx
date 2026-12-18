import { Rect } from 'react-konva';
import type { ObstacleObject } from '../../types/models';
import ObjectWrapper from './ObjectWrapper';

interface Props {
  object: ObstacleObject;
  selected: boolean;
  onContextMenu?: (e: import('konva/lib/Node').KonvaEventObject<PointerEvent>) => void;
}

export default function Obstacle({ object, selected, onContextMenu }: Props) {
  const { width, height, color } = object;

  return (
    <ObjectWrapper object={object} selected={selected} bboxWidth={width} bboxHeight={height} onContextMenu={onContextMenu}>
      <Rect
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        fill={color ?? '#ef4444'}
        stroke="#7f1d1d"
        strokeWidth={1}
        opacity={0.75}
        dash={[6, 4]}
      />
    </ObjectWrapper>
  );
}
