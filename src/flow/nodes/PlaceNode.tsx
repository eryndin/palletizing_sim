import type { NodeProps } from '@xyflow/react';
import type { FlowNode } from '../../state/flowStore';
import { PointNodeBase } from './PointNodeBase';

export default function PlaceNode(props: NodeProps<FlowNode>) {
  return <PointNodeBase {...props} pointType="place" />;
}
