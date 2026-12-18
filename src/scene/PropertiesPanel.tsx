import type { ReactNode } from 'react';
import { Trash2, Copy } from 'lucide-react';
import { useSceneStore } from '../state/sceneStore';
import { useFlowStore } from '../state/flowStore';
import type { ConveyorObject, PalletObject, RobotObject, ObstacleObject } from '../types/models';

function FlowNodeProperties({ nodeId }: { nodeId: string }) {
  const node = useFlowStore((s) => s.nodes[nodeId]);
  const updateNodeData = useFlowStore((s) => s.updateNodeData);
  const removeNode = useFlowStore((s) => s.removeNode);
  const points = useSceneStore((s) => s.points);

  if (!node) return <div className="p-4 text-sm text-slate-400">Шаг не найден.</div>;

  const candidates = node.data.nodeType !== 'delay' ? Object.values(points).filter((p) => p.type === node.data.nodeType) : [];

  return (
    <div className="p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">
          Шаг: {node.data.nodeType === 'pick' ? 'Pick' : node.data.nodeType === 'place' ? 'Place' : 'Delay'}
        </h2>
        <button className="text-red-500 hover:text-red-600" onClick={() => removeNode(node.id)} title="Удалить шаг">
          <Trash2 size={16} />
        </button>
      </div>
      <TextField label="Название" value={node.data.label} onChange={(v) => updateNodeData(node.id, { label: v })} />
      {node.data.nodeType !== 'delay' ? (
        <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
          <span>Точка</span>
          <select
            className="w-36 border border-slate-200 rounded px-2 py-1 text-sm"
            value={node.data.pointId ?? ''}
            onChange={(e) => updateNodeData(node.id, { pointId: e.target.value || undefined })}
          >
            <option value="">— выбрать —</option>
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <NumberField
          label="Длительность, с"
          step={0.1}
          value={node.data.durationSec ?? 0}
          onChange={(v) => updateNodeData(node.id, { durationSec: v })}
        />
      )}
    </div>
  );
}

function NumberField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        className="w-28 border border-slate-200 rounded px-2 py-1 text-sm text-right"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
      <span>{label}</span>
      <input
        type="text"
        className="w-32 border border-slate-200 rounded px-2 py-1 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mt-3 mb-1 first:mt-0">{children}</h3>;
}

export default function PropertiesPanel() {
  const selected = useSceneStore((s) => s.selected);
  const objects = useSceneStore((s) => s.objects);
  const points = useSceneStore((s) => s.points);
  const updateObject = useSceneStore((s) => s.updateObject);
  const updatePoint = useSceneStore((s) => s.updatePoint);
  const removeObject = useSceneStore((s) => s.removeObject);
  const removePoint = useSceneStore((s) => s.removePoint);
  const duplicateObject = useSceneStore((s) => s.duplicateObject);
  const pointIdInUse = useFlowStore((s) => s.pointIdInUse);

  if (!selected) {
    return (
      <div className="p-4 text-sm text-slate-400">
        Выделите объект, точку или шаг процесса, чтобы отредактировать его параметры.
      </div>
    );
  }

  if (selected.kind === 'flowNode') {
    return <FlowNodeProperties nodeId={selected.id} />;
  }

  if (selected.kind === 'point') {
    const point = points[selected.id];
    if (!point) return null;
    const parent = objects[point.parentObjectId];
    const inUse = pointIdInUse(point.id);
    return (
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Точка {point.type === 'pick' ? 'Pick' : 'Place'}</h2>
          <button className="text-red-500 hover:text-red-600" onClick={() => removePoint(point.id)} title="Удалить точку">
            <Trash2 size={16} />
          </button>
        </div>
        <p className="text-xs text-slate-400">Родитель: {parent?.name ?? '—'}</p>
        {!inUse && <p className="text-xs text-amber-600">Точка не используется ни в одном шаге процесса</p>}
        <SectionTitle>Общее</SectionTitle>
        <TextField label="Подпись" value={point.label} onChange={(v) => updatePoint(point.id, { label: v })} />
        <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
          <span>Тип</span>
          <select
            className="border border-slate-200 rounded px-2 py-1 text-sm"
            value={point.type}
            onChange={(e) => updatePoint(point.id, { type: e.target.value as 'pick' | 'place' })}
          >
            <option value="pick">Pick</option>
            <option value="place">Place</option>
          </select>
        </label>
        <SectionTitle>Смещение (локальное)</SectionTitle>
        <NumberField label="X" value={point.localOffset.x} onChange={(v) => updatePoint(point.id, { localOffset: { ...point.localOffset, x: v } })} />
        <NumberField label="Y" value={point.localOffset.y} onChange={(v) => updatePoint(point.id, { localOffset: { ...point.localOffset, y: v } })} />
      </div>
    );
  }

  const obj = objects[selected.id];
  if (!obj) return null;

  return (
    <div className="p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">{obj.name}</h2>
        <div className="flex items-center gap-2">
          <button className="text-slate-400 hover:text-slate-600" onClick={() => duplicateObject(obj.id)} title="Дублировать">
            <Copy size={16} />
          </button>
          <button className="text-red-500 hover:text-red-600" onClick={() => removeObject(obj.id)} title="Удалить объект">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <SectionTitle>Общее</SectionTitle>
      <TextField label="Имя" value={obj.name} onChange={(v) => updateObject(obj.id, { name: v })} />
      <NumberField label="Позиция X" value={obj.position.x} onChange={(v) => updateObject(obj.id, { position: { ...obj.position, x: v } })} />
      <NumberField label="Позиция Y" value={obj.position.y} onChange={(v) => updateObject(obj.id, { position: { ...obj.position, y: v } })} />
      <NumberField label="Поворот °" value={obj.rotation} onChange={(v) => updateObject(obj.id, { rotation: v })} />
      <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
        <span>Цвет</span>
        <input type="color" value={obj.color ?? '#64748b'} onChange={(e) => updateObject(obj.id, { color: e.target.value })} />
      </label>

      {obj.type === 'conveyor' && (
        <>
          <SectionTitle>Конвейер</SectionTitle>
          <NumberField label="Длина" value={(obj as ConveyorObject).length} onChange={(v) => updateObject(obj.id, { length: v } as Partial<ConveyorObject>)} />
          <NumberField label="Ширина" value={(obj as ConveyorObject).width} onChange={(v) => updateObject(obj.id, { width: v } as Partial<ConveyorObject>)} />
        </>
      )}

      {obj.type === 'pallet' && (
        <>
          <SectionTitle>Палета</SectionTitle>
          <NumberField label="Ширина" value={(obj as PalletObject).width} onChange={(v) => updateObject(obj.id, { width: v } as Partial<PalletObject>)} />
          <NumberField label="Глубина" value={(obj as PalletObject).depth} onChange={(v) => updateObject(obj.id, { depth: v } as Partial<PalletObject>)} />
        </>
      )}

      {obj.type === 'obstacle' && (
        <>
          <SectionTitle>Препятствие</SectionTitle>
          <NumberField label="Ширина" value={(obj as ObstacleObject).width} onChange={(v) => updateObject(obj.id, { width: v } as Partial<ObstacleObject>)} />
          <NumberField label="Высота" value={(obj as ObstacleObject).height} onChange={(v) => updateObject(obj.id, { height: v } as Partial<ObstacleObject>)} />
        </>
      )}

      {obj.type === 'robot' && (
        <>
          <SectionTitle>Робот</SectionTitle>
          <NumberField label="Reach min" value={(obj as RobotObject).reachMin} onChange={(v) => updateObject(obj.id, { reachMin: v } as Partial<RobotObject>)} />
          <NumberField label="Reach max" value={(obj as RobotObject).reachMax} onChange={(v) => updateObject(obj.id, { reachMax: v } as Partial<RobotObject>)} />
          <NumberField
            label="Cycle time, с"
            step={0.1}
            value={(obj as RobotObject).cycleTimeSec}
            onChange={(v) => updateObject(obj.id, { cycleTimeSec: v } as Partial<RobotObject>)}
          />
          <NumberField
            label="Скорость, м/с"
            step={0.1}
            value={(obj as RobotObject).speedMps}
            onChange={(v) => updateObject(obj.id, { speedMps: v } as Partial<RobotObject>)}
          />
        </>
      )}

      <SectionTitle>Точки объекта</SectionTitle>
      <div className="space-y-1">
        {Object.values(points)
          .filter((p) => p.parentObjectId === obj.id)
          .map((p) => (
            <button
              key={p.id}
              className="w-full flex items-center justify-between text-left text-sm px-2 py-1 rounded hover:bg-slate-100 border border-slate-100"
              onClick={() => useSceneStore.getState().select({ kind: 'point', id: p.id })}
            >
              <span>
                <span className={`inline-block w-2 h-2 rounded-full mr-2 ${p.type === 'pick' ? 'bg-sky-400' : 'bg-cyan-400'}`} />
                {p.label}
              </span>
              <span className="text-xs text-slate-400">{p.type}</span>
            </button>
          ))}
        {Object.values(points).filter((p) => p.parentObjectId === obj.id).length === 0 && (
          <p className="text-xs text-slate-400">Нет точек. ПКМ по объекту на сцене → добавить точку.</p>
        )}
      </div>
    </div>
  );
}
