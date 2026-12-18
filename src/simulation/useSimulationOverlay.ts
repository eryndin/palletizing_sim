import { useMemo } from 'react';
import { useSceneStore } from '../state/sceneStore';
import { useFlowStore } from '../state/flowStore';
import { useSimulationStore } from '../state/simulationStore';
import { runSimulation, getActiveTransitsAtTime } from './simulationEngine';
import type { ActiveTransit, SimulationIssue } from '../types/models';

export interface RenderTransit extends ActiveTransit {
  progress: number;
}

export interface SimulationOverlay {
  transits: RenderTransit[];
  issues: SimulationIssue[];
  issueIds: Set<string>;
  horizonSec: number;
  stats: ReturnType<typeof runSimulation>['stats'];
}

/** Пересчитывает движок симуляции при изменении сцены/графа/конфига и возвращает срез на currentTime */
export function useSimulationOverlay(): SimulationOverlay {
  const objects = useSceneStore((s) => s.objects);
  const points = useSceneStore((s) => s.points);

  const nodes = useFlowStore((s) => s.nodes);
  const edges = useFlowStore((s) => s.edges);
  const groups = useFlowStore((s) => s.groups);
  const groupOrder = useFlowStore((s) => s.groupOrder);
  const orderedChain = useFlowStore((s) => s.orderedChain);
  const edgesInGroup = useFlowStore((s) => s.edgesInGroup);

  const config = useSimulationStore((s) => s.config);
  const currentTime = useSimulationStore((s) => s.currentTime);

  const result = useMemo(() => {
    return runSimulation(
      { objects, points },
      { groups, groupOrder, orderedChainOf: orderedChain, edgesInGroup },
      config
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objects, points, nodes, edges, groups, groupOrder, config]);

  const active = getActiveTransitsAtTime(result.transits, currentTime).map((t) => ({
    ...t,
    progress: t.endTime === t.startTime ? 1 : (currentTime - t.startTime) / (t.endTime - t.startTime),
  }));

  const issueIds = new Set(result.issues.map((i) => i.relatedId));

  return { transits: active, issues: result.issues, issueIds, horizonSec: result.horizonSec, stats: result.stats };
}
