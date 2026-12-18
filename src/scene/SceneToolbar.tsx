import { Box, Layers, Bot, Octagon, Magnet, Eye, EyeOff } from 'lucide-react';
import { useSceneStore } from '../state/sceneStore';

export default function SceneToolbar() {
  const addObject = useSceneStore((s) => s.addObject);
  const showReachZones = useSceneStore((s) => s.showReachZones);
  const toggleReachZones = useSceneStore((s) => s.toggleReachZones);
  const snapEnabled = useSceneStore((s) => s.snapEnabled);
  const toggleSnap = useSceneStore((s) => s.toggleSnap);
  const gridSize = useSceneStore((s) => s.gridSize);
  const setGridSize = useSceneStore((s) => s.setGridSize);

  const btn = 'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm';

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
      <button className={btn} onClick={() => addObject('conveyor')}>
        <Layers size={16} /> Конвейер
      </button>
      <button className={btn} onClick={() => addObject('pallet')}>
        <Box size={16} /> Палета
      </button>
      <button className={btn} onClick={() => addObject('robot')}>
        <Bot size={16} /> Робот
      </button>
      <button className={btn} onClick={() => addObject('obstacle')}>
        <Octagon size={16} /> Препятствие
      </button>

      <div className="w-px h-6 bg-slate-300 mx-1" />

      <button className={`${btn} ${showReachZones ? 'bg-blue-50 border-blue-300 text-blue-700' : ''}`} onClick={toggleReachZones}>
        {showReachZones ? <Eye size={16} /> : <EyeOff size={16} />} Зона охвата
      </button>

      <button className={`${btn} ${snapEnabled ? 'bg-blue-50 border-blue-300 text-blue-700' : ''}`} onClick={toggleSnap}>
        <Magnet size={16} /> Snap
      </button>

      <label className="flex items-center gap-1.5 text-sm text-slate-600 ml-1">
        Сетка:
        <input
          type="number"
          className="w-16 border border-slate-200 rounded px-1.5 py-1 text-sm"
          value={gridSize}
          min={2}
          onChange={(e) => setGridSize(Number(e.target.value) || 20)}
        />
        px
      </label>
    </div>
  );
}
