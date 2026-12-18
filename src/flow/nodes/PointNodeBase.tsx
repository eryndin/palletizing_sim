import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { FlowNode } from '../../state/flowStore';
import { useFlowStore } from '../../state/flowStore';
import { useSceneStore } from '../../state/sceneStore';
import { useSimulationOverlay } from '../../simulation/useSimulationOverlay';
import type { PointType } from '../../types/models';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';

export function PointNodeBase({ id, data, selected, pointType }: NodeProps<FlowNode> & { pointType: PointType }) {
  const updateNodeData = useFlowStore((s) => s.updateNodeData);
  const points = useSceneStore((s) => s.points);
  const { issueIds } = useSimulationOverlay();

  const candidates = Object.values(points).filter((p) => p.type === pointType);
  const hasError = issueIds.has(id) || !data.pointId;
  const accent = pointType === 'pick' ? 'border-sky-400 bg-sky-50' : 'border-cyan-400 bg-cyan-50';

  return (
    <div
      className={`rounded-lg border-2 px-3 py-2 min-w-[180px] shadow-sm ${hasError ? 'border-red-400 bg-red-50' : accent} ${selected ? 'ring-2 ring-blue-400' : ''}`}
    >
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5" />
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1">
        {pointType === 'pick' ? <ArrowUpFromLine size={13} /> : <ArrowDownToLine size={13} />}
        {pointType === 'pick' ? 'Pick' : 'Place'}
      </div>
      <select
        className="w-full text-sm border border-slate-200 rounded px-1.5 py-1 bg-white"
        value={data.pointId ?? ''}
        onChange={(e) => updateNodeData(id, { pointId: e.target.value || undefined })}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <option value="">— выбрать точку —</option>
        {candidates.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5" />
    </div>
  );
}
