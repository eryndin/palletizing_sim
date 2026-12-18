import { useSimulationOverlay } from '../simulation/useSimulationOverlay';
import { useSceneStore } from '../state/sceneStore';
import { useFlowStore } from '../state/flowStore';
import { formatTime } from '../utils/geometry';

export default function StatsPanel() {
  const { stats, issues } = useSimulationOverlay();
  const objects = useSceneStore((s) => s.objects);
  const groups = useFlowStore((s) => s.groups);

  const hasRobots = stats.robotStats.length > 0;
  const hasGroups = stats.groupStats.length > 0;

  if (!hasRobots && !hasGroups && issues.length === 0) {
    return (
      <div className="p-3 text-xs text-slate-400">
        Статистика появится после добавления роботов и хотя бы одной группы процесса.
      </div>
    );
  }

  return (
    <div className="p-3 space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Статистика</h3>

      {hasRobots && (
        <div className="space-y-1">
          {stats.robotStats.map((rs) => (
            <div key={rs.robotId} className="flex items-center justify-between text-xs">
              <span className="text-slate-600 truncate max-w-[110px]">{objects[rs.robotId]?.name ?? rs.robotId}</span>
              <span className="text-slate-400">занят {formatTime(rs.busyTimeSec)}</span>
              <span className="font-medium text-slate-700 w-12 text-right">{rs.utilizationPct.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}

      {hasGroups && (
        <div className="space-y-1 border-t border-slate-100 pt-2">
          {stats.groupStats.map((gs) => (
            <div key={gs.groupId} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 truncate max-w-[110px]">
                <span className="w-2 h-2 rounded-full" style={{ background: groups[gs.groupId]?.color }} />
                {groups[gs.groupId]?.name ?? gs.groupId}
              </span>
              <span className="text-slate-400">циклов: {gs.completedCycles}</span>
              <span className="font-medium text-slate-700 w-16 text-right">{gs.averageCycleTimeSec.toFixed(1)} с</span>
            </div>
          ))}
        </div>
      )}

      {issues.length > 0 && (
        <div className="space-y-1 border-t border-slate-100 pt-2">
          {issues.slice(0, 6).map((issue, i) => (
            <div key={i} className={`text-xs flex items-start gap-1 ${issue.level === 'error' ? 'text-red-600' : 'text-amber-600'}`}>
              <span>{issue.level === 'error' ? '⛔' : '⚠'}</span>
              <span>{issue.message}</span>
            </div>
          ))}
          {issues.length > 6 && <p className="text-xs text-slate-400">и ещё {issues.length - 6}…</p>}
        </div>
      )}
    </div>
  );
}
