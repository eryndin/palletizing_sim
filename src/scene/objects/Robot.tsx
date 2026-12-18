import { Circle, Ring, RegularPolygon } from 'react-konva';
import type { RobotObject } from '../../types/models';
import ObjectWrapper from './ObjectWrapper';
import { useSceneStore } from '../../state/sceneStore';

interface Props {
  object: RobotObject;
  selected: boolean;
  onContextMenu?: (e: import('konva/lib/Node').KonvaEventObject<PointerEvent>) => void;
}

export default function Robot({ object, selected, onContextMenu }: Props) {
  const { reachMin, reachMax, color } = object;
  const showReachZones = useSceneStore((s) => s.showReachZones);
  const bodySize = 36;

  return (
    <ObjectWrapper object={object} selected={selected} bboxWidth={bodySize} bboxHeight={bodySize} onContextMenu={onContextMenu}>
      {showReachZones && (
        <>
          {reachMin > 0 ? (
            <Ring innerRadius={reachMin} outerRadius={reachMax} fill={color ?? '#2563eb'} opacity={0.12} listening={false} />
          ) : (
            <Circle radius={reachMax} fill={color ?? '#2563eb'} opacity={0.12} listening={false} />
          )}
          <Circle radius={reachMax} stroke={color ?? '#2563eb'} strokeWidth={1.5} opacity={0.5} listening={false} dash={[6, 4]} />
          {reachMin > 0 && (
            <Circle radius={reachMin} stroke={color ?? '#2563eb'} strokeWidth={1} opacity={0.4} listening={false} dash={[3, 3]} />
          )}
        </>
      )}
      <Circle radius={bodySize / 2} fill={color ?? '#2563eb'} stroke="#1e3a8a" strokeWidth={2} />
      <RegularPolygon sides={3} radius={bodySize / 4} fill="#fff" rotation={0} y={-2} listening={false} />
    </ObjectWrapper>
  );
}
