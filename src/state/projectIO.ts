import { useSceneStore } from './sceneStore';
import { useFlowStore } from './flowStore';
import { useSimulationStore } from './simulationStore';

const STORAGE_KEY = 'palletizing-sim-project-v1';
const PROJECT_VERSION = 1;

export interface ProjectFile {
  version: number;
  savedAt: string;
  scene: {
    objects: ReturnType<typeof useSceneStore.getState>['objects'];
    points: ReturnType<typeof useSceneStore.getState>['points'];
    objectOrder: string[];
    gridSize: number;
    showReachZones: boolean;
  };
  flow: {
    nodes: ReturnType<typeof useFlowStore.getState>['nodes'];
    edges: ReturnType<typeof useFlowStore.getState>['edges'];
    groups: ReturnType<typeof useFlowStore.getState>['groups'];
    groupOrder: string[];
  };
  simulation: {
    config: ReturnType<typeof useSimulationStore.getState>['config'];
  };
}

export function serializeProject(): ProjectFile {
  const scene = useSceneStore.getState();
  const flow = useFlowStore.getState();
  const sim = useSimulationStore.getState();
  return {
    version: PROJECT_VERSION,
    savedAt: new Date().toISOString(),
    scene: {
      objects: scene.objects,
      points: scene.points,
      objectOrder: scene.objectOrder,
      gridSize: scene.gridSize,
      showReachZones: scene.showReachZones,
    },
    flow: {
      nodes: flow.nodes,
      edges: flow.edges,
      groups: flow.groups,
      groupOrder: flow.groupOrder,
    },
    simulation: {
      config: sim.config,
    },
  };
}

function isValidProject(data: unknown): data is ProjectFile {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.version === 'number' &&
    typeof d.scene === 'object' &&
    d.scene !== null &&
    typeof d.flow === 'object' &&
    d.flow !== null &&
    typeof d.simulation === 'object' &&
    d.simulation !== null
  );
}

export function applyProject(data: ProjectFile) {
  const scene = data.scene as ProjectFile['scene'];
  const flow = data.flow as ProjectFile['flow'];
  useSceneStore.getState().loadScene({ objects: scene.objects ?? {}, points: scene.points ?? {}, objectOrder: scene.objectOrder ?? [] });
  useSceneStore.setState({ gridSize: scene.gridSize ?? 20, showReachZones: scene.showReachZones ?? true });
  useFlowStore.getState().loadFlow({ nodes: flow.nodes ?? {}, edges: flow.edges ?? {}, groups: flow.groups ?? {}, groupOrder: flow.groupOrder ?? [] });
  if (data.simulation?.config) useSimulationStore.getState().loadConfig(data.simulation.config);
}

export function downloadProjectJSON(filename = 'palletizing-project.json') {
  const data = serializeProject();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function loadProjectFromFile(file: File): Promise<{ ok: true } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!isValidProject(parsed)) {
          resolve({ ok: false, error: 'Файл не похож на проект симулятора (нет обязательных полей).' });
          return;
        }
        applyProject(parsed);
        resolve({ ok: true });
      } catch (err) {
        resolve({ ok: false, error: `Не удалось разобрать JSON: ${(err as Error).message}` });
      }
    };
    reader.onerror = () => resolve({ ok: false, error: 'Не удалось прочитать файл.' });
    reader.readAsText(file);
  });
}

export function saveToLocalStorage() {
  try {
    const data = serializeProject();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // пропускаем молча (например, если localStorage недоступен)
  }
}

export function loadFromLocalStorage(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!isValidProject(parsed)) return false;
    applyProject(parsed);
    return true;
  } catch {
    return false;
  }
}

let autosaveTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleAutosave(debounceMs = 1000) {
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    saveToLocalStorage();
  }, debounceMs);
}
