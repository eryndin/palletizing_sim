import { X } from 'lucide-react';
import { useSimulationStore } from '../state/simulationStore';

function secondsToHMS(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  return [h, m, s].map((v) => v.toString().padStart(2, '0')).join(':');
}

function hmsToSeconds(hms: string): number {
  const parts = hms.split(':').map((p) => Number(p) || 0);
  while (parts.length < 3) parts.unshift(0);
  const [h, m, s] = parts;
  return h * 3600 + m * 60 + s;
}

export default function SimulationSettingsModal() {
  const open = useSimulationStore((s) => s.settingsOpen);
  const setOpen = useSimulationStore((s) => s.setSettingsOpen);
  const config = useSimulationStore((s) => s.config);
  const setConfig = useSimulationStore((s) => s.setConfig);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setOpen(false)}>
      <div className="bg-white rounded-lg shadow-xl w-[420px] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800">Настройки симуляции</h2>
          <button className="text-slate-400 hover:text-slate-600" onClick={() => setOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="flex items-center justify-between text-sm text-slate-600 mb-1">
              <span>Simulation Run Time (ЧЧ:ММ:СС)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled={config.infiniteRunTime}
                className="flex-1 border border-slate-200 rounded px-2 py-1 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                value={secondsToHMS(config.runTimeSec)}
                onChange={(e) => setConfig({ runTimeSec: hmsToSeconds(e.target.value) })}
              />
              <label className="flex items-center gap-1.5 text-xs text-slate-500">
                <input
                  type="checkbox"
                  checked={config.infiniteRunTime}
                  onChange={(e) => setConfig({ infiniteRunTime: e.target.checked })}
                />
                бесконечно (∞)
              </label>
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-600 mb-1 block">Warm Up Time (ЧЧ:ММ:СС)</label>
            <input
              type="text"
              className="w-full border border-slate-200 rounded px-2 py-1 text-sm"
              value={secondsToHMS(config.warmUpTimeSec)}
              onChange={(e) => setConfig({ warmUpTimeSec: hmsToSeconds(e.target.value) })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={config.repeat} onChange={(e) => setConfig({ repeat: e.target.checked })} />
            Repeat (повторять цикл после завершения)
          </label>

          <div>
            <label className="text-sm text-slate-600 mb-1 block">Simulation Mode</label>
            <div className="flex gap-2">
              {(['real', 'virtual'] as const).map((mode) => (
                <button
                  key={mode}
                  className={`flex-1 px-3 py-1.5 rounded text-sm border ${
                    config.mode === mode ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                  onClick={() => setConfig({ mode })}
                >
                  {mode === 'real' ? 'Real Time' : 'Virtual Time'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          className="mt-5 w-full bg-blue-600 hover:bg-blue-700 text-white rounded py-2 text-sm font-medium"
          onClick={() => setOpen(false)}
        >
          Готово
        </button>
      </div>
    </div>
  );
}
