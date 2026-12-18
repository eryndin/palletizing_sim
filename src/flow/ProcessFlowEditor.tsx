import { useCallback, useMemo } from 'react';
import { ReactFlow, ReactFlowProvider, Background, Controls, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Plus, ArrowUpFromLine, ArrowDownToLine, Clock } from 'lucide-react';
import { useFlowStore } from '../state/flowStore';
import { useSceneStore } from '../state/sceneStore';
import FlowGroupTabs from './FlowGroupTabs';
import PickNode from './nodes/PickNode';
import PlaceNode from './nodes/PlaceNode';
import DelayNode from './nodes/DelayNode';
import type { FlowNodeType } from '../types/models';

const nodeTypes = { pick: PickNode, place: PlaceNode, delay: DelayNode };

function FlowCanvas() {
  const activeGroupId = useFlowStore((s) => s.activeGroupId);
  const groups = useFlowStore((s) => s.groups);
  const addNode = useFlowStore((s) => s.addNode);
  const onNodesChange = useFlowStore((s) => s.onNodesChange);
  const onEdgesChange = useFlowStore((s) => s.onEdgesChange);
  const onConnect = useFlowStore((s) => s.onConnect);
  const allNodes = useFlowStore((s) => s.nodes);
  const allEdges = useFlowStore((s) => s.edges);
  const select = useSceneStore((s) => s.select);
  const selected = useSceneStore((s) => s.selected);

  const group = activeGroupId ? groups[activeGroupId] : null;

  const nodes = useMemo(() => {
    if (!group) return [];
    return group.nodeIds
      .map((id) => allNodes[id])
      .filter(Boolean)
      .map((n) => ({ ...n, selected: selected?.kind === 'flowNode' && selected.id === n.id }));
  }, [group, allNodes, selected]);

  const edges = useMemo(() => {
    if (!group) return [];
    return group.edgeIds.map((id) => allEdges[id]).filter(Boolean);
  }, [group, allEdges]);

  const handleAddStep = useCallback(
    (nodeType: FlowNodeType) => {
      if (!activeGroupId) return;
      const count = group?.nodeIds.length ?? 0;
      const id = addNode(activeGroupId, nodeType, { x: 60 + count * 200, y: 80 });
      select({ kind: 'flowNode', id });
    },
    [activeGroupId, addNode, group, select]
  );

  if (!group) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        Создайте Flow Group, чтобы начать строить процесс.
      </div>
    );
  }

  const stepBtn = 'flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 shadow-sm';

  return (
    <div className="relative w-full h-full">
      <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5">
        <button className={stepBtn} onClick={() => handleAddStep('pick')}>
          <Plus size={12} /> <ArrowUpFromLine size={12} /> Pick
        </button>
        <button className={stepBtn} onClick={() => handleAddStep('place')}>
          <Plus size={12} /> <ArrowDownToLine size={12} /> Place
        </button>
        <button className={stepBtn} onClick={() => handleAddStep('delay')}>
          <Plus size={12} /> <Clock size={12} /> Delay
        </button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, n) => select({ kind: 'flowNode', id: n.id })}
        onPaneClick={() => select(null)}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#cbd5e1" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

export default function ProcessFlowEditor() {
  return (
    <div className="flex flex-col h-full bg-slate-50">
      <FlowGroupTabs />
      <div className="flex-1 min-h-0">
        <ReactFlowProvider>
          <FlowCanvas />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
