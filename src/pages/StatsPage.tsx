import {
  AlarmClock,
  Check,
  CheckSquare,
  DoorOpen,
  Download,
  Hourglass,
  Info,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { RightSidebar } from '@/components/RightSidebar';
import { calculateHabitStreak, useStore } from '@/context/StoreContext';
import { formatDateKey, TAG_META } from '@/data/presets';
import { downloadFocusReceipt } from '@/lib/focusReceipt';
import { SubjectTag } from '@/types/study';

type StatsRange = 'week' | 'month' | 'year';

const SUGGESTED_HABITS: { title: string; tag: SubjectTag }[] = [
  { title: 'Solve 2 ICPC / CF problems', tag: 'icpc' },
  { title: '1h MIT lecture or problem set', tag: 'mit' },
  { title: 'Review lecture notes same day', tag: 'school' },
  { title: 'Workout + 7.5h sleep', tag: 'health' },
];

const TAGS: SubjectTag[] = ['icpc', 'mit', 'math', 'school', 'health'];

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
    todayKey,
    todayMinutes,
    activeStreakDays,
    activityByDate,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    logStudySession,
  } = useStore();

  const [range, setRange] = useState<StatsRange>('week');
  const [heatmapWeeks, setHeatmapWeeks] = useState<14 | 52>(14);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitTag, setHabitTag] = useState<SubjectTag>('icpc');
  const [manualMins, setManualMins] = useState('');
  const [manualTag, setManualTag] = useState<SubjectTag>('icpc');
  const [manualNote, setManualNote] = useState('');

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
  const heatmapCols = useMemo(() => {
    const weeks = heatmapWeeks;
    const today = new Date();
    const todayDow = today.getDay();
    const startOffset = -(weeks * 7 - 1 - (6 - todayDow));
    const cols: { key: string; count: number; future: boolean }[][] = [];
    for (let w = 0; w < weeks; w++) {
      const col: { key: string; count: number; future: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(today);
        dt.setDate(today.getDate() + startOffset + w * 7 + d);
        const key = formatDateKey(dt);
        const future = key > todayKey;
        col.push({ key, count: future ? 0 : activityByDate[key] || 0, future });
      }
      cols.push(col);
    }
    return cols;
  }, [activityByDate, todayKey, heatmapWeeks]);

  // 4 KPI Cards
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

  const subjectBreakdown = useMemo(() => {
    const totals: Record<SubjectTag, number> = {
      icpc: 0,
      mit: 0,
      math: 0,
      school: 0,
      health: 0,
    };
    let grand = 0;
    for (const s of state.sessions) {
      totals[s.tag] = (totals[s.tag] || 0) + s.minutes;
      grand += s.minutes;
    }
    return TAGS.map((t) => ({
      tag: t,
      minutes: totals[t],
      pct: grand > 0 ? Math.round((totals[t] / grand) * 100) : 0,
    })).sort((a, b) => b.minutes - a.minutes);
  }, [state.sessions]);

  const handleExportCsv = () => {
    const header = 'dateKey,minutes,tag,roomTitle,note,loggedAt\n';
    const rows = state.sessions
      .map((s) =>
        [
          s.dateKey,
          s.minutes,
          s.tag,
          `"${(s.roomTitle || '').replace(/"/g, '""')}"`,
          `"${(s.note || '').replace(/"/g, '""')}"`,
          s.loggedAt,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyverse-sessions-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formattedTotal =
    chartData.totalMinutes >= 60
      ? `${(chartData.totalMinutes / 60).toFixed(1)} hours`
      : `${chartData.totalMinutes} minutes`;

  const handleLogManual = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(manualMins, 10);
    if (!mins || mins <= 0) return;
    logStudySession(mins, manualTag, manualNote);
    setManualMins('');
    setManualNote('');
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    addHabit(habitTitle, habitTag);
    setHabitTitle('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <header className="px-5 md:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Study Stats</h1>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#9E95C2]">{dateRangeLabel}</span>
          <button
            type="button"
            onClick={() =>
              downloadFocusReceipt({
                displayName: state.displayName,
                todayMinutes,
                activeStreakDays,
                tasksCompleted: kpis.tasksCompleted,
                topTagLabel:
                  subjectBreakdown[0] && subjectBreakdown[0].minutes > 0
                    ? TAG_META[subjectBreakdown[0].tag].label
                    : undefined,
              })
            }
            title="Download a shareable PNG Focus Receipt"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] hover:brightness-110 text-xs font-bold text-white cursor-pointer">
            <Share2 className="w-3.5 h-3.5" />
            Share Focus Card
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            title="Export study sessions as CSV"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#190F36] border border-[#2D1F5B] hover:border-violet-500 text-xs font-semibold text-violet-200 cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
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

            {/* Row 3: Quick Manual Study Log + 14-week Heatmap + Daily Habits */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* GitHub-style Activity Heatmap & Manual Session Logger */}
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">
                      {heatmapWeeks}-Week Consistency Grid
                    </h3>
                    <div className="inline-flex rounded-lg bg-[#0E0722] border border-[#2D1F5B] p-0.5">
                      {([14, 52] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setHeatmapWeeks(w)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                            heatmapWeeks === w
                              ? 'bg-violet-600 text-white'
                              : 'text-[#9E95C2] hover:text-white'
                          }`}>
                          {w}w
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div
                      className="grid gap-1"
                      style={{
                        gridTemplateColumns: `repeat(${heatmapWeeks}, minmax(${heatmapWeeks === 52 ? '8px' : '12px'}, 1fr))`,
                      }}>
                      {heatmapCols.map((col, wIdx) => (
                        <div key={wIdx} className="space-y-1">
                          {col.map((cell) => {
                            const bg = cell.future
                              ? 'bg-transparent'
                              : cell.count === 0
                                ? 'bg-[#261A4A]'
                                : cell.count === 1
                                  ? 'bg-emerald-900'
                                  : cell.count <= 3
                                    ? 'bg-emerald-700'
                                    : 'bg-emerald-500';
                            return (
                              <div
                                key={cell.key}
                                title={`${cell.key}: ${cell.count} actions`}
                                className={`aspect-square rounded-sm ${bg}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleLogManual}
                  className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                  <h3 className="text-sm font-bold text-white">Log Offline Study Session</h3>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="Minutes (e.g., 60)"
                      value={manualMins}
                      onChange={(e) => setManualMins(e.target.value)}
                      className="w-36 rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white font-mono-tabular focus:outline-none focus:border-violet-500"
                    />
                    <select
                      value={manualTag}
                      onChange={(e) => setManualTag(e.target.value as SubjectTag)}
                      className="rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white font-semibold">
                      {TAGS.map((t) => (
                        <option key={t} value={t}>
                          {TAG_META[t].label}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Topic (optional)"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      className="flex-1 min-w-[140px] rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                      Log
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                  <h3 className="text-sm font-bold text-white">Focus by Subject</h3>
                  <div className="space-y-2">
                    {subjectBreakdown.map((item) => (
                      <div key={item.tag} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-gray-200">
                            {TAG_META[item.tag].label}
                          </span>
                          <span className="text-[#9E95C2] font-mono-tabular">
                            {item.minutes}m ({item.pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#0E0722] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all"
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {state.goals.length > 0 && (
                  <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">Syllabus Goal Progress</h3>
                    <div className="space-y-2.5">
                      {state.goals.map((g) => {
                        const done = g.topics.filter((t) => t.done).length;
                        const total = g.topics.length;
                        const pct = total ? Math.round((done / total) * 100) : 0;
                        return (
                          <div key={g.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-gray-200 truncate">{g.title}</span>
                              <span className="text-[#9E95C2] font-mono-tabular shrink-0">
                                {done}/{total} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#0E0722] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: TAG_META[g.tag].color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Daily Habits */}
              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">Daily Habits</h3>
                <form onSubmit={handleAddHabit} className="flex flex-wrap gap-2">
                  <input
                    placeholder="Add habit (e.g., Solve 2 ICPC problems)"
                    value={habitTitle}
                    onChange={(e) => setHabitTitle(e.target.value)}
                    className="flex-1 min-w-[160px] rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                  />
                  <select
                    value={habitTag}
                    onChange={(e) => setHabitTag(e.target.value as SubjectTag)}
                    className="rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white font-semibold">
                    {TAGS.map((t) => (
                      <option key={t} value={t}>
                        {TAG_META[t].label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                    Add
                  </button>
                </form>

                {state.habits.length === 0 ? (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs text-[#9E95C2]">Quick starter habits:</p>
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTED_HABITS.map((s) => (
                        <button
                          key={s.title}
                          type="button"
                          onClick={() => addHabit(s.title, s.tag)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#221647] border border-[#2D1F5B] hover:border-violet-500 text-xs font-medium text-white cursor-pointer">
                          <Plus className="w-3.5 h-3.5 text-violet-400" />
                          {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-[#2D1F5B]">
                    {state.habits.map((h) => {
                      const doneToday = h.completedDates.includes(todayKey);
                      const streak = calculateHabitStreak(h.completedDates);
                      return (
                        <div key={h.id} className="py-2.5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleHabitDate(h.id, todayKey)}
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                              doneToday
                                ? 'bg-emerald-500 border-emerald-500'
                                : 'border-[#544685] hover:border-violet-400'
                            }`}>
                            {doneToday && <Check className="w-3 h-3 text-white" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{h.title}</p>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[h.tag].badgeClass}`}>
                              {TAG_META[h.tag].label}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-bold font-mono-tabular ${
                              streak > 0 ? 'text-emerald-400' : 'text-[#9E95C2]'
                            }`}>
                            {streak}d
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteHabit(h.id)}
                            className="text-[#6B6193] hover:text-rose-400 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <RightSidebar showSuggested />
        </div>
      </div>
    </div>
  );
}
