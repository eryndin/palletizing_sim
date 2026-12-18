import { useEffect, useRef } from 'react';
import TopToolbar from './components/TopToolbar';
import SceneToolbar from './scene/SceneToolbar';
import SceneCanvas from './scene/SceneCanvas';
import PropertiesPanel from './scene/PropertiesPanel';
import ProcessFlowEditor from './flow/ProcessFlowEditor';
import TimelineBar from './components/TimelineBar';
import SimulationSettingsModal from './components/SimulationSettingsModal';
import StatsPanel from './components/StatsPanel';
import { useSimulationClock } from './simulation/useSimulationClock';
import { useSceneStore } from './state/sceneStore';
import { useFlowStore } from './state/flowStore';
import { useSimulationStore } from './state/simulationStore';
import { loadFromLocalStorage, scheduleAutosave } from './state/projectIO';

export default function App() {
  useSimulationClock();
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      loadFromLocalStorage();
    }
  }, []);

  useEffect(() => {
    const unsubScene = useSceneStore.subscribe(() => scheduleAutosave());
    const unsubFlow = useFlowStore.subscribe(() => scheduleAutosave());
    const unsubSim = useSimulationStore.subscribe(() => scheduleAutosave());
    return () => {
      unsubScene();
      unsubFlow();
      unsubSim();
    };
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-100 text-slate-800">
      <TopToolbar />
      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 flex flex-col">
          <SceneToolbar />
          <div className="flex-1 min-h-0 grid grid-rows-2">
            <div className="min-h-0 border-b-2 border-slate-300">
              <SceneCanvas />
            </div>
            <div className="min-h-0">
              <ProcessFlowEditor />
            </div>
          </div>
          <TimelineBar />
        </div>
        <div className="w-80 shrink-0 border-l border-slate-200 bg-white overflow-y-auto flex flex-col">
          <PropertiesPanel />
          <div className="mt-auto border-t border-slate-200">
            <StatsPanel />
          </div>
        </div>
      </div>
      <SimulationSettingsModal />
    </div>
  );
}
