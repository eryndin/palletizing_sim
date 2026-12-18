import { Play, Pause, SkipBack, AlertTriangle } from 'lucide-react';
import { useSimulationStore } from '../state/simulationStore';
import { useSimulationOverlay } from '../simulation/useSimulationOverlay';
import { formatTime } from '../utils/geometry';

const SPEEDS = [0.5, 1, 2, 4];

export default function TimelineBar() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const currentTime = useSimulationStore((s) => s.currentTime);
  const config = useSimulationStore((s) => s.config);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const seek = useSimulationStore((s) => s.seek);
  const toStart = useSimulationStore((s) => s.toStart);
  const setConfig = useSimulationStore((s) => s.setConfig);

  const { issues, horizonSec } = useSimulationOverlay();
  const errorCount = issues.filter((i) => i.level === 'error').length;
  const total = config.infiniteRunTime ? horizonSec : config.runTimeSec;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-white border-t border-slate-200">
      <button
        className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600"
        onClick={toStart}
        title="В начало"
      >
        <SkipBack size={15} />
      </button>
      <button
        className="w-9 h-9 flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-700 text-white"
        onClick={togglePlay}
        title={isPlaying ? 'Пауза' : 'Старт'}
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>

      <input
        type="range"
        min={0}
        max={total}
        step={0.1}
        value={Math.min(currentTime, total)}
        onChange={(e) => seek(Number(e.target.value))}
        className="flex-1 accent-blue-600"
      />

      <span className="text-sm tabular-nums text-slate-600 min-w-[90px] text-center">
        {formatTime(currentTime)} / {config.infiniteRunTime ? '∞' : formatTime(config.runTimeSec)}
      </span>

      <div className="flex items-center gap-1">
        {SPEEDS.map((sp) => (
          <button
            key={sp}
            className={`px-2 py-1 rounded text-xs font-medium ${
              config.speedMultiplier === sp ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            onClick={() => setConfig({ speedMultiplier: sp })}
          >
            x{sp}
          </button>
        ))}
      </div>

      {errorCount > 0 && (
        <div className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-red-50 text-red-600 border border-red-200">
          <AlertTriangle size={13} /> Проблемы: {errorCount}
        </div>
      )}
    </div>
  );
}
