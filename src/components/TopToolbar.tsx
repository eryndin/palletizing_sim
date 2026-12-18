import { useRef, useState } from 'react';
import { Save, FolderOpen, Settings, FileWarning } from 'lucide-react';
import { useSimulationStore } from '../state/simulationStore';
import { downloadProjectJSON, loadProjectFromFile } from '../state/projectIO';

export default function TopToolbar() {
  const setSettingsOpen = useSimulationStore((s) => s.setSettingsOpen);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLoadClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await loadProjectFromFile(file);
    if (!result.ok) {
      setError(result.error);
      setTimeout(() => setError(null), 5000);
    }
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-slate-900 text-white">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-sm">Palletizing Cell Simulator</span>
        <span className="text-xs text-slate-400">2D · вид сверху</span>
      </div>
      <div className="flex items-center gap-2">
        {error && (
          <span className="flex items-center gap-1 text-xs text-red-300 bg-red-900/40 px-2 py-1 rounded">
            <FileWarning size={13} /> {error}
          </span>
        )}
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm bg-slate-800 hover:bg-slate-700"
          onClick={() => downloadProjectJSON()}
        >
          <Save size={14} /> Сохранить
        </button>
        <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm bg-slate-800 hover:bg-slate-700" onClick={handleLoadClick}>
          <FolderOpen size={14} /> Загрузить
        </button>
        <input type="file" accept="application/json" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm bg-slate-800 hover:bg-slate-700"
          onClick={() => setSettingsOpen(true)}
          title="Настройки симуляции"
        >
          <Settings size={14} />
        </button>
      </div>
    </div>
  );
}
