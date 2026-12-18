import { useState } from 'react';
import { Plus, X, Pencil } from 'lucide-react';
import { useFlowStore } from '../state/flowStore';

export default function FlowGroupTabs() {
  const groups = useFlowStore((s) => s.groups);
  const groupOrder = useFlowStore((s) => s.groupOrder);
  const activeGroupId = useFlowStore((s) => s.activeGroupId);
  const setActiveGroup = useFlowStore((s) => s.setActiveGroup);
  const addGroup = useFlowStore((s) => s.addGroup);
  const renameGroup = useFlowStore((s) => s.renameGroup);
  const recolorGroup = useFlowStore((s) => s.recolorGroup);
  const removeGroup = useFlowStore((s) => s.removeGroup);

  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 bg-slate-50 border-b border-slate-200 overflow-x-auto">
      {groupOrder.map((id) => {
        const g = groups[id];
        if (!g) return null;
        const active = id === activeGroupId;
        return (
          <div
            key={id}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm cursor-pointer border ${
              active ? 'bg-white border-slate-300 shadow-sm font-medium' : 'border-transparent hover:bg-slate-100 text-slate-600'
            }`}
            onClick={() => setActiveGroup(id)}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: g.color }} />
            {editingId === id ? (
              <input
                autoFocus
                className="w-24 text-sm border border-slate-300 rounded px-1"
                value={g.name}
                onChange={(e) => renameGroup(id, e.target.value)}
                onBlur={() => setEditingId(null)}
                onKeyDown={(e) => e.key === 'Enter' && setEditingId(null)}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span>{g.name}</span>
            )}
            <input
              type="color"
              value={g.color}
              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => recolorGroup(id, e.target.value)}
              title="Цвет группы"
            />
            <button
              className="text-slate-400 hover:text-slate-600"
              onClick={(e) => {
                e.stopPropagation();
                setEditingId(id);
              }}
              title="Переименовать"
            >
              <Pencil size={12} />
            </button>
            <button
              className="text-slate-400 hover:text-red-500"
              onClick={(e) => {
                e.stopPropagation();
                removeGroup(id);
              }}
              title="Удалить группу"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
      <button
        className="flex items-center gap-1 px-2.5 py-1 rounded-md text-sm text-slate-500 hover:bg-slate-100 border border-dashed border-slate-300"
        onClick={() => addGroup()}
      >
        <Plus size={14} /> Группа
      </button>
    </div>
  );
}
