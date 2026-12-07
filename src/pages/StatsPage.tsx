import { AlarmClock, CheckSquare, DoorOpen, Hourglass, Info } from 'lucide-react';
import { useMemo, useState } from 'react';

import { RightSidebar } from '@/components/RightSidebar';
import { useStore } from '@/context/StoreContext';
import { formatDateKey } from '@/data/presets';

type StatsRange = 'week' | 'month' | 'year';

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function StatsPage() {
  const {
    state,
    activeStreakDays,
    activityByDate,
  } = useStore();

  const [range, setRange] = useState<StatsRange>('week');

  const dateRangeLabel = useMemo(() => {
    const now = new Date();
    if (range === 'year') return String(now.getFullYear());
    if (range === 'month') {
      return now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    const dow = now.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const mon = new Date(now);
    mon.setDate(now.getDate() + mondayOffset);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${fmt(mon)} – ${fmt(sun)}`;
  }, [range]);

  // Focus Time Chart Data
  const chartData = useMemo(() => {
    const now = new Date();
    if (range === 'week') {
      const dow = now.getDay();
      const mondayOffset = dow === 0 ? -6 : 1 - dow;
      const labels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const values: number[] = [];
      let total = 0;
      let todayIdx = 0;
      const today = formatDateKey(now);

      for (let i = 0; i < 7; i++) {
        const dt = new Date(now);
        dt.setDate(now.getDate() + mondayOffset + i);
        const key = formatDateKey(dt);
        if (key === today) todayIdx = i;
        const mins = state.sessions
          .filter((s) => s.dateKey === key)
          .reduce((sum, s) => sum + s.minutes, 0);
        values.push(mins);
        total += mins;
      }
      return { values, labels, totalMinutes: total, activeIndex: todayIdx };
    }

    if (range === 'month') {
      const year = now.getFullYear();
      const month = now.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const values: number[] = [];
      let total = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const mins = state.sessions
          .filter((s) => s.dateKey === key)
          .reduce((sum, s) => sum + s.minutes, 0);
        values.push(mins);
        total += mins;
      }
      return {
        values,
        labels: ['1', '8', '15', '22', String(daysInMonth)],
        totalMinutes: total,
        activeIndex: now.getDate() - 1,
      };
    }

    const year = now.getFullYear();
    const values: number[] = [];
    let total = 0;
    for (let m = 0; m < 12; m++) {
      const prefix = `${year}-${String(m + 1).padStart(2, '0')}`;
      const mins = state.sessions
        .filter((s) => s.dateKey.startsWith(prefix))
        .reduce((sum, s) => sum + s.minutes, 0);
      values.push(mins);
      total += mins;
    }
    return {
      values,
      labels: ['JAN', 'MAR', 'MAY', 'JUL', 'SEP', 'NOV'],
      totalMinutes: total,
      activeIndex: now.getMonth(),
    };
  }, [state.sessions, range]);

  const maxMins = Math.max(60, ...chartData.values);
  const svgW = 540;
  const svgH = 165;
  const padL = 10;
  const padR = 46;
  const padT = 18;
  const padB = 14;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const svgPoints = chartData.values.map((val, idx) => {
    const count = chartData.values.length;
    const x = count <= 1 ? padL : padL + (idx / (count - 1)) * plotW;
    const y = padT + plotH - Math.min(1, val / maxMins) * plotH;
    return { x, y };
  });
  const pathD = buildSmoothPath(svgPoints);
  const activePt = svgPoints[Math.min(chartData.activeIndex, svgPoints.length - 1)] ?? svgPoints[0];

  // Study Streak Month Calendar
  const monthWeeks = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDow = new Date(year, month, 1).getDay();
    const mondayOffset = firstDow === 0 ? 6 : firstDow - 1;

    const cells: ({ day: number; key: string; active: boolean; isToday: boolean } | null)[] = [];
    for (let i = 0; i < mondayOffset; i++) cells.push(null);

    const curDay = now.getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        key,
        active: (activityByDate[key] || 0) > 0,
        isToday: d === curDay,
      });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const rows: (typeof cells)[] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [activityByDate]);

  // 14-week GitHub Contribution Heatmap
  const kpis = useMemo(() => {
    const totalMins = state.sessions.reduce((sum, s) => sum + s.minutes, 0);
    const activeDays = Object.keys(activityByDate).filter((k) => activityByDate[k] > 0).length;
    const avgHours = activeDays > 0 ? Number((totalMins / 60 / activeDays).toFixed(1)) : 0;
    const longestMins = state.sessions.reduce((m, s) => Math.max(m, s.minutes), 0);
    const longestHours = Number((longestMins / 60).toFixed(1));
    const roomsJoined = state.joinedRoomIds.length;
    const tasksCompleted = state.todos.filter((t) => t.completed).length;
    return { avgHours, longestHours, roomsJoined, tasksCompleted };
  }, [state.sessions, state.joinedRoomIds, state.todos, activityByDate]);

  const formattedTotal =
    chartData.totalMinutes >= 60
      ? `${(chartData.totalMinutes / 60).toFixed(1)} hours`
      : `${chartData.totalMinutes} minutes`;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <header className="px-5 md:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Study Stats</h1>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#9E95C2]">{dateRangeLabel}</span>
          <div className="inline-flex rounded-xl bg-[#190F36] border border-[#2D1F5B] p-1 gap-1">
            {(['week', 'month', 'year'] as StatsRange[]).map((r) => {
              const active = range === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                    active ? 'bg-violet-600 text-white' : 'text-[#9E95C2] hover:text-white'
                  }`}>
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 md:px-7 pb-10">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="w-full flex-1 space-y-5">
            {/* Row 1: Focus Time Curve + Study Streak Calendar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Focus Time Card */}
              <div className="md:col-span-7 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-bold text-white">Focus Time</h2>
                    <Info className="w-3.5 h-3.5 text-[#9E95C2]" />
                  </div>
                  <p className="text-xs text-[#9E95C2] mt-0.5">
                    So far this {range}, you have studied:{' '}
                    <span className="text-emerald-400 font-bold">{formattedTotal}</span>
                  </p>
                </div>

                <div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="webFocusGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#3B82F6" />
                        <stop offset="60%" stopColor="#8B5CF6" />
                        <stop offset="100%" stopColor="#E879F9" />
                      </linearGradient>
                    </defs>

                    <line
                      x1={padL}
                      y1={padT}
                      x2={svgW - padR}
                      y2={padT}
                      stroke="#2D1F5B"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={padL}
                      y1={padT + plotH / 2}
                      x2={svgW - padR}
                      y2={padT + plotH / 2}
                      stroke="#2D1F5B"
                      strokeDasharray="4 4"
                    />

                    <text
                      x={svgW - padR + 8}
                      y={padT + 4}
                      fill="#9E95C2"
                      fontSize="11"
                      fontWeight="600">
                      {Number((maxMins / 60).toFixed(1))} h
                    </text>
                    <text
                      x={svgW - padR + 8}
                      y={padT + plotH / 2 + 4}
                      fill="#9E95C2"
                      fontSize="11"
                      fontWeight="600">
                      {Number((maxMins / 120).toFixed(1))} h
                    </text>

                    {pathD && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="url(#webFocusGrad)"
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                    )}

                    {activePt && (
                      <>
                        <circle
                          cx={activePt.x}
                          cy={activePt.y}
                          r={8}
                          fill="rgba(232,121,249,0.28)"
                        />
                        <circle cx={activePt.x} cy={activePt.y} r={4} fill="#FFFFFF" />
                      </>
                    )}
                  </svg>

                  <div className="flex justify-between pr-10 pl-1 text-[10px] font-bold tracking-wider text-[#9E95C2]">
                    {chartData.labels.map((lbl) => (
                      <span key={lbl}>{lbl}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Study Streak Calendar */}
              <div className="md:col-span-5 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-5 space-y-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-bold text-white">Study Streak</h2>
                    <Info className="w-3.5 h-3.5 text-[#9E95C2]" />
                  </div>
                  <p className="text-xs text-[#9E95C2] mt-0.5">
                    You are currently on a{' '}
                    <span className="text-emerald-400 font-bold">
                      {activeStreakDays} {activeStreakDays === 1 ? 'day' : 'days'} streak
                    </span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="grid grid-cols-7 text-center text-[11px] font-bold text-[#9E95C2]">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>

                  {monthWeeks.map((row, rIdx) => (
                    <div key={rIdx} className="grid grid-cols-7 gap-1 place-items-center">
                      {row.map((cell, cIdx) => {
                        if (!cell) return <div key={`e-${rIdx}-${cIdx}`} className="w-7 h-7" />;
                        return (
                          <div
                            key={cell.key}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold font-mono-tabular ${
                              cell.isToday
                                ? 'bg-white text-[#110629] ring-2 ring-violet-300 font-extrabold'
                                : cell.active
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-[#24184A] text-[#9E95C2]'
                            }`}>
                            {cell.day}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: 4 KPI Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Hourglass className="w-3.5 h-3.5 text-amber-400" />
                  <span>Avg / Day</span>
                </div>
                <div className="text-3xl font-bold text-white font-mono-tabular">
                  {kpis.avgHours}
                </div>
                <div className="text-xs text-[#9E95C2]">hours</div>
              </div>

              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <AlarmClock className="w-3.5 h-3.5 text-rose-400" />
                  <span>Longest session</span>
                </div>
                <div className="text-3xl font-bold text-white font-mono-tabular">
                  {kpis.longestHours}
                </div>
                <div className="text-xs text-[#9E95C2]">hours</div>
              </div>

              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <DoorOpen className="w-3.5 h-3.5 text-violet-400" />
                  <span>Rooms joined</span>
                </div>
                <div className="text-3xl font-bold text-white font-mono-tabular">
                  {kpis.roomsJoined}
                </div>
                <div className="text-xs text-[#9E95C2]">rooms</div>
              </div>

              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tasks completed</span>
                </div>
                <div className="text-3xl font-bold text-white font-mono-tabular">
                  {kpis.tasksCompleted}
                </div>
                <div className="text-xs text-[#9E95C2]">tasks</div>
              </div>
            </div>
          </div>

          <RightSidebar showSuggested />
        </div>
      </div>
    </div>
  );
}
