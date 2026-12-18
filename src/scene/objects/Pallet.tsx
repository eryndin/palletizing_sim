import { Rect, Line } from 'react-konva';
import type { PalletObject } from '../../types/models';
import ObjectWrapper from './ObjectWrapper';

interface Props {
  object: PalletObject;
  selected: boolean;
  onContextMenu?: (e: import('konva/lib/Node').KonvaEventObject<PointerEvent>) => void;
}

export default function Pallet({ object, selected, onContextMenu }: Props) {
  const { width, depth, color } = object;

  return (
    <ObjectWrapper object={object} selected={selected} bboxWidth={width} bboxHeight={depth} onContextMenu={onContextMenu}>
      <Rect
        x={-width / 2}
        y={-depth / 2}
        width={width}
        height={depth}
        fill={color ?? '#a16207'}
        stroke="#713f12"
        strokeWidth={1}
        cornerRadius={2}
      />
      {/* планки поддона для визуального узнавания */}
      <Line points={[-width / 2, -depth / 2, width / 2, depth / 2]} stroke="#713f12" strokeWidth={1} opacity={0.3} listening={false} />
      <Line points={[width / 2, -depth / 2, -width / 2, depth / 2]} stroke="#713f12" strokeWidth={1} opacity={0.3} listening={false} />
    </ObjectWrapper>
  );
}
