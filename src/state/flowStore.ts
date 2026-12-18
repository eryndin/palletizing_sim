import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { Edge, Node, NodeChangeset, EdgeChangeset } from '@xyflow/react';
import { addEdge as rfAddEdge } from '@xyflow/react';
import type { Connection } from '@xyflow/react';
import type { FlowNodeData, FlowNodeType, FlowGroup } from '../types/models';

export type FlowNode = Node<FlowNodeData>;

const GROUP_COLORS = ['#3b82f6', '#16a34a', '#f59e0b', '#db2777', '#8b5cf6', '#0891b2'];

interface FlowState {
  nodes: Record<string, FlowNode>;
  edges: Record<string, Edge>;
  groups: Record<string, FlowGroup>;
  groupOrder: string[];
  activeGroupId: string | null;

  addGroup: (name?: string) => string;
  renameGroup: (id: string, name: string) => void;
  recolorGroup: (id: string, color: string) => void;
  removeGroup: (id: string) => void;
  setActiveGroup: (id: string) => void;

  addNode: (groupId: string, nodeType: FlowNodeType, position: { x: number; y: number }) => string;
  updateNodeData: (id: string, patch: Partial<FlowNodeData>) => void;
  removeNode: (id: string) => void;

  onNodesChange: (changes: NodeChangeset<FlowNode>) => void;
  onEdgesChange: (changes: EdgeChangeset<Edge>) => void;
  onConnect: (connection: Connection) => void;
  removeEdge: (id: string) => void;

  nodesInGroup: (groupId: string) => FlowNode[];
  edgesInGroup: (groupId: string) => Edge[];
  orderedChain: (groupId: string) => FlowNode[]; // линейная цепочка от начала к концу

  pointIdInUse: (pointId: string) => boolean;
  removeNodesByPointId: (pointId: string) => void;

  loadFlow: (data: {
    nodes: Record<string, FlowNode>;
    edges: Record<string, Edge>;
    groups: Record<string, FlowGroup>;
    groupOrder: string[];
  }) => void;
  resetFlow: () => void;
}

function defaultLabel(nodeType: FlowNodeType): string {
  if (nodeType === 'pick') return 'Pick';
  if (nodeType === 'place') return 'Place';
  return 'Delay';
}

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: {},
  edges: {},
  groups: {},
  groupOrder: [],
  activeGroupId: null,

  addGroup: (name) => {
    const id = nanoid();
    const idx = get().groupOrder.length;
    const group: FlowGroup = {
      id,
      name: name ?? `Группа ${idx + 1}`,
      color: GROUP_COLORS[idx % GROUP_COLORS.length],
      nodeIds: [],
      edgeIds: [],
    };
    set((s) => ({
      groups: { ...s.groups, [id]: group },
      groupOrder: [...s.groupOrder, id],
      activeGroupId: id,
    }));
    return id;
  },

  renameGroup: (id, name) =>
    set((s) => (s.groups[id] ? { groups: { ...s.groups, [id]: { ...s.groups[id], name } } } : s)),

  recolorGroup: (id, color) =>
    set((s) => (s.groups[id] ? { groups: { ...s.groups, [id]: { ...s.groups[id], color } } } : s)),

  removeGroup: (id) => {
    set((s) => {
      const group = s.groups[id];
      if (!group) return s;
      const nodeIds = new Set(group.nodeIds);
      const edgeIds = new Set(group.edgeIds);
      const restNodes = Object.fromEntries(Object.entries(s.nodes).filter(([nid]) => !nodeIds.has(nid)));
      const restEdges = Object.fromEntries(Object.entries(s.edges).filter(([eid]) => !edgeIds.has(eid)));
      const { [id]: _removedGroup, ...restGroups } = s.groups;
      const newOrder = s.groupOrder.filter((gid) => gid !== id);
      return {
        nodes: restNodes,
        edges: restEdges,
        groups: restGroups,
        groupOrder: newOrder,
        activeGroupId: s.activeGroupId === id ? newOrder[0] ?? null : s.activeGroupId,
      };
    });
  },

  setActiveGroup: (id) => set({ activeGroupId: id }),

  addNode: (groupId, nodeType, position) => {
    const id = nanoid();
    const node: FlowNode = {
      id,
      type: nodeType,
      position,
      data: {
        label: defaultLabel(nodeType),
        nodeType,
        durationSec: nodeType === 'delay' ? 2 : undefined,
      },
    };
    set((s) => {
      const group = s.groups[groupId];
      if (!group) return s;
      return {
        nodes: { ...s.nodes, [id]: node },
        groups: { ...s.groups, [groupId]: { ...group, nodeIds: [...group.nodeIds, id] } },
      };
    });
    return id;
  },

  updateNodeData: (id, patch) => {
    set((s) => {
      const node = s.nodes[id];
      if (!node) return s;
      return { nodes: { ...s.nodes, [id]: { ...node, data: { ...node.data, ...patch } } } };
    });
  },

  removeNode: (id) => {
    set((s) => {
      const { [id]: _removedNode, ...restNodes } = s.nodes;
      const edgesToRemove = Object.values(s.edges).filter((e) => e.source === id || e.target === id);
      const edgeIds = new Set(edgesToRemove.map((e) => e.id));
      const restEdges = Object.fromEntries(Object.entries(s.edges).filter(([eid]) => !edgeIds.has(eid)));
      const groups = Object.fromEntries(
        Object.entries(s.groups).map(([gid, g]) => [
          gid,
          { ...g, nodeIds: g.nodeIds.filter((nid) => nid !== id), edgeIds: g.edgeIds.filter((eid) => !edgeIds.has(eid)) },
        ])
      );
      return { nodes: restNodes, edges: restEdges, groups };
    });
  },

  onNodesChange: (changes) => {
    set((s) => {
      const nodes: Record<string, FlowNode> = { ...s.nodes };
      const removedIds: string[] = [];
      for (const change of changes) {
        if (change.type === 'position') {
          const node = nodes[change.id];
          if (node && change.position) nodes[change.id] = { ...node, position: change.position };
        } else if (change.type === 'select') {
          const node = nodes[change.id];
          if (node) nodes[change.id] = { ...node, selected: change.selected };
        } else if (change.type === 'remove') {
          delete nodes[change.id];
          removedIds.push(change.id);
        }
      }
      let groups = s.groups;
      if (removedIds.length > 0) {
        const removedSet = new Set(removedIds);
        groups = Object.fromEntries(
          Object.entries(s.groups).map(([gid, g]) => [gid, { ...g, nodeIds: g.nodeIds.filter((id) => !removedSet.has(id)) }])
        );
      }
      return { nodes, groups };
    });
  },

  onEdgesChange: (changes) => {
    set((s) => {
      const edges: Record<string, Edge> = { ...s.edges };
      for (const change of changes) {
        if (change.type === 'select') {
          const edge = edges[change.id];
          if (edge) edges[change.id] = { ...edge, selected: change.selected };
        } else if (change.type === 'remove') {
          delete edges[change.id];
        }
      }
      return { edges };
    });
  },

  onConnect: (connection) => {
    set((s) => {
      // разрешаем только линейные цепочки: один выход из ноды, один вход в ноду
      const sourceHasOutgoing = Object.values(s.edges).some((e) => e.source === connection.source);
      const targetHasIncoming = Object.values(s.edges).some((e) => e.target === connection.target);
      if (sourceHasOutgoing || targetHasIncoming) return s;

      const list = rfAddEdge({ ...connection, id: nanoid(), animated: false }, Object.values(s.edges));
      const edges: Record<string, Edge> = {};
      list.forEach((e) => (edges[e.id] = e));
      const newEdge = list.find((e) => !s.edges[e.id]);
      let groups = s.groups;
      if (newEdge) {
        const groupId = Object.keys(s.groups).find((gid) => s.groups[gid].nodeIds.includes(connection.source ?? ''));
        if (groupId) {
          groups = { ...s.groups, [groupId]: { ...s.groups[groupId], edgeIds: [...s.groups[groupId].edgeIds, newEdge.id] } };
        }
      }
      return { edges, groups };
    });
  },

  removeEdge: (id) => {
    set((s) => {
      const { [id]: _removedEdge, ...rest } = s.edges;
      const groups = Object.fromEntries(
        Object.entries(s.groups).map(([gid, g]) => [gid, { ...g, edgeIds: g.edgeIds.filter((eid) => eid !== id) }])
      );
      return { edges: rest, groups };
    });
  },

  nodesInGroup: (groupId) => {
    const group = get().groups[groupId];
    if (!group) return [];
    return group.nodeIds.map((id) => get().nodes[id]).filter(Boolean);
  },

  edgesInGroup: (groupId) => {
    const group = get().groups[groupId];
    if (!group) return [];
    return group.edgeIds.map((id) => get().edges[id]).filter(Boolean);
  },

  orderedChain: (groupId) => {
    const nodes = get().nodesInGroup(groupId);
    const edges = get().edgesInGroup(groupId);
    if (nodes.length === 0) return [];
    const targets = new Set(edges.map((e) => e.target));
    const start = nodes.find((n) => !targets.has(n.id)) ?? nodes[0];
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const nextOf = new Map(edges.map((e) => [e.source, e.target]));
    const chain: FlowNode[] = [];
    let cur: FlowNode | undefined = start;
    const visited = new Set<string>();
    while (cur && !visited.has(cur.id)) {
      chain.push(cur);
      visited.add(cur.id);
      const nextId = nextOf.get(cur.id);
      cur = nextId ? byId.get(nextId) : undefined;
    }
    return chain;
  },

  pointIdInUse: (pointId) => Object.values(get().nodes).some((n) => n.data.pointId === pointId),

  removeNodesByPointId: (pointId) => {
    const ids = Object.values(get().nodes)
      .filter((n) => n.data.pointId === pointId)
      .map((n) => n.id);
    ids.forEach((id) => get().updateNodeData(id, { pointId: undefined }));
  },

  loadFlow: (data) => set({ nodes: data.nodes, edges: data.edges, groups: data.groups, groupOrder: data.groupOrder, activeGroupId: data.groupOrder[0] ?? null }),
  resetFlow: () => set({ nodes: {}, edges: {}, groups: {}, groupOrder: [], activeGroupId: null }),
}));
