import { create } from 'zustand';
import type { SimulationConfig } from '../types/models';

interface SimulationState {
  config: SimulationConfig;
  isPlaying: boolean;
  currentTime: number;
  settingsOpen: boolean;

  setConfig: (patch: Partial<SimulationConfig>) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (t: number) => void;
  tick: (dt: number) => void;
  toStart: () => void;
  setSettingsOpen: (open: boolean) => void;
  loadConfig: (config: SimulationConfig) => void;
}

const DEFAULT_CONFIG: SimulationConfig = {
  runTimeSec: 60,
  warmUpTimeSec: 0,
  repeat: true,
  speedMultiplier: 1,
  infiniteRunTime: false,
  mode: 'virtual',
};

export const useSimulationStore = create<SimulationState>((set, get) => ({
  config: DEFAULT_CONFIG,
  isPlaying: false,
  currentTime: 0,
  settingsOpen: false,

  setConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  seek: (t) => {
    const { config } = get();
    const max = config.infiniteRunTime ? Math.max(t, 0) : config.runTimeSec;
    set({ currentTime: Math.max(0, Math.min(t, max)) });
  },
  tick: (dt) => {
    const { config, currentTime } = get();
    const next = currentTime + dt * config.speedMultiplier;
    if (!config.infiniteRunTime && next >= config.runTimeSec) {
      if (config.repeat) {
        set({ currentTime: 0 });
      } else {
        set({ currentTime: config.runTimeSec, isPlaying: false });
      }
    } else {
      set({ currentTime: next });
    }
  },
  toStart: () => set({ currentTime: 0 }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  loadConfig: (config) => set({ config }),
}));
