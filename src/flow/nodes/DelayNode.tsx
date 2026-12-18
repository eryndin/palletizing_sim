import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Clock } from 'lucide-react';
import type { FlowNode } from '../../state/flowStore';
import { useFlowStore } from '../../state/flowStore';

export default function DelayNode({ id, data, selected }: NodeProps<FlowNode>) {
  const updateNodeData = useFlowStore((s) => s.updateNodeData);

  return (
    <div className={`rounded-lg border-2 border-amber-300 bg-amber-50 px-3 py-2 min-w-[160px] shadow-sm ${selected ? 'ring-2 ring-blue-400' : ''}`}>
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5" />
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1">
        <Clock size={13} /> Delay
      </div>
      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="number"
          step={0.1}
          min={0}
          className="w-16 border border-slate-200 rounded px-1.5 py-1 text-sm"
          value={data.durationSec ?? 0}
          onChange={(e) => updateNodeData(id, { durationSec: Number(e.target.value) })}
          onPointerDown={(e) => e.stopPropagation()}
        />
        <span className="text-slate-500">сек</span>
      </label>
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5" />
    </div>
  );
}
