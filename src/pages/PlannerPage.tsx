import { ArrowRightCircle, CalendarPlus, Check, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useStore } from '@/context/StoreContext';
import { formatDateKey, SYLLABUS_TEMPLATES, TAG_META } from '@/data/presets';
import { SubjectTag } from '@/types/study';

const TAGS: SubjectTag[] = ['icpc', 'mit', 'math', 'school', 'health'];

function buildDays(count = 7) {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const list = [];
  for (let i = 0; i < count; i++) {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    list.push({
      key: formatDateKey(dt),
      short: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : dayNames[dt.getDay()],
      num: dt.getDate(),
      full: dt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
    });
  }
  return list;
}

export function PlannerPage() {
  const {
    state,
    todayKey,
    addTodo,
    toggleTodo,
    deleteTodo,
    setDailyNote,
    addGoal,
    addGoalFromTemplate,
    deleteGoal,
    toggleTopic,
    addTopic,
    deleteTopic,
  } = useStore();

  const days = useMemo(() => buildDays(7), []);
  const [selectedDay, setSelectedDay] = useState(todayKey);

  // Add task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTime, setTaskTime] = useState('');
  const [taskTag, setTaskTag] = useState<SubjectTag>('icpc');

  // Goals UI
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(
    state.goals[0]?.id ?? null
  );
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalTag, setGoalTag] = useState<SubjectTag>('mit');
  const [goalTopics, setGoalTopics] = useState('');

  const dayTodos = useMemo(() => {
    const list = state.todos.filter((t) => t.dateKey === selectedDay);
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [state.todos, selectedDay]);

  const overdueTodos = useMemo(
    () => state.todos.filter((t) => !t.completed && t.dateKey < todayKey),
    [state.todos, todayKey]
  );

  const [scheduledTopicIds, setScheduledTopicIds] = useState<Record<string, boolean>>({});

  const handleRolloverOverdue = () => {
    for (const item of overdueTodos) {
      addTodo(item.title, item.tag, todayKey, item.timeBlock);
      deleteTodo(item.id);
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTodo(taskTitle, taskTag, selectedDay, taskTime);
    setTaskTitle('');
    setTaskTime('');
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    addGoal(
      goalTitle,
      goalTag,
      goalTarget,
      goalTopics
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    setGoalTitle('');
    setGoalTarget('');
    setGoalTopics('');
    setShowNewGoal(false);
  };

  const selectedDayMeta = days.find((d) => d.key === selectedDay) ?? days[0];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="px-5 md:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Goals & Planner
          </h1>
          <p className="text-xs text-[#9E95C2]">
            Daily schedule, ICPC drills, MIT coursework & semester checklists
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewGoal((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2E6BFF] to-[#8A2BE2] text-xs font-bold text-white cursor-pointer">
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 md:px-7 pb-10">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* Left Column: Daily Tasks & Time Blocks */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const active = d.key === selectedDay;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDay(d.key)}
                    className={`px-3 py-2 rounded-xl border text-center min-w-[60px] transition cursor-pointer ${
                      active
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-[#190F36] border-[#2D1F5B] text-[#9E95C2] hover:text-white'
                    }`}>
                    <div className="text-[10px] font-semibold">{d.short}</div>
                    <div className="text-sm font-bold font-mono-tabular">{d.num}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">{selectedDayMeta.full}</h2>
                <span className="text-xs text-[#9E95C2] font-mono-tabular">
                  {dayTodos.filter((t) => t.completed).length}/{dayTodos.length} done
                </span>
              </div>

              {selectedDay === todayKey && overdueTodos.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-amber-200">
                    {overdueTodos.length} unfinished {overdueTodos.length === 1 ? 'task' : 'tasks'} from earlier days
                  </span>
                  <button
                    type="button"
                    onClick={handleRolloverOverdue}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold text-amber-200 cursor-pointer shrink-0">
                    <ArrowRightCircle className="w-3.5 h-3.5" />
                    Move to Today
                  </button>
                </div>
              )}

              <form onSubmit={handleAddTodo} className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Add task (e.g., Solve 3 CF Div2 C/D or MIT 18.06 Lec 4)"
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="flex-1 rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white placeholder:text-[#6B6193] focus:outline-none focus:border-violet-500"
                  />
                  <input
                    placeholder="18:00–19:30"
                    value={taskTime}
                    onChange={(e) => setTaskTime(e.target.value)}
                    className="sm:w-28 rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white font-mono-tabular placeholder:text-[#6B6193] focus:outline-none focus:border-violet-500"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {TAGS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTaskTag(t)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                          taskTag === t
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                        }`}>
                        {TAG_META[t].label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                    Add Task
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#2D1F5B] pt-1">
                {dayTodos.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#9E95C2]">
                    No tasks scheduled for this day yet.
                  </p>
                ) : (
                  dayTodos.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTodo(item.id)}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                          item.completed
                            ? 'bg-emerald-500 border-emerald-500'
                            : 'border-[#544685] hover:border-violet-400'
                        }`}>
                        {item.completed && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            item.completed ? 'line-through text-[#6B6193]' : 'text-white'
                          }`}>
                          {item.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[item.tag].badgeClass}`}>
                            {TAG_META[item.tag].label}
                          </span>
                          {item.timeBlock && (
                            <span className="text-[11px] text-[#9E95C2] font-mono-tabular">
                              {item.timeBlock}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteTodo(item.id)}
                        className="text-[#6B6193] hover:text-rose-400 cursor-pointer p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Daily Scratchpad */}
            <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#9E95C2]">
                Daily Notes
              </h3>
              <textarea
                rows={3}
                placeholder="Notes, problems to upsolve, or key takeaways..."
                value={state.dailyNotes[selectedDay] ?? ''}
                onChange={(e) => setDailyNote(selectedDay, e.target.value)}
                className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white placeholder:text-[#6B6193] focus:outline-none focus:border-violet-500"
              />
            </div>
          </section>

          {/* Right Column: Goals & Real Syllabus Breakdowns */}
          <section className="space-y-4">
            {showNewGoal && (
              <form
                onSubmit={handleCreateGoal}
                className="rounded-2xl bg-[#190F36] border border-violet-500/50 p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">Create Goal / Syllabus</h3>
                <input
                  required
                  placeholder="Title (e.g., Codeforces 1900+ or MIT 6.006)"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                />
                <div className="flex flex-wrap gap-2">
                  {TAGS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setGoalTag(t)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        goalTag === t
                          ? 'bg-violet-600 border-violet-500 text-white'
                          : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                      }`}>
                      {TAG_META[t].label}
                    </button>
                  ))}
                  <input
                    placeholder="Target (e.g. 60 Days)"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="flex-1 min-w-[120px] rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-2.5 py-1 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder={'Topics (one per line)\nTopic 1\nTopic 2'}
                  value={goalTopics}
                  onChange={(e) => setGoalTopics(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white focus:outline-none focus:border-violet-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewGoal(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#221647] text-xs font-semibold text-[#9E95C2] cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-violet-600 text-xs font-bold text-white cursor-pointer">
                    Create Goal
                  </button>
                </div>
              </form>
            )}

            {state.goals.map((goal) => {
              const done = goal.topics.filter((t) => t.done).length;
              const total = goal.topics.length;
              const pct = total ? Math.round((done / total) * 100) : 0;
              const expanded = expandedGoalId === goal.id;

              return (
                <div
                  key={goal.id}
                  className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setExpandedGoalId(expanded ? null : goal.id)}
                    className="w-full flex items-start justify-between gap-3 text-left cursor-pointer">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[goal.tag].badgeClass}`}>
                          {TAG_META[goal.tag].label}
                        </span>
                        {goal.targetDate && (
                          <span className="text-[11px] text-[#9E95C2]">{goal.targetDate}</span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white">{goal.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-violet-300 font-mono-tabular">
                        {done}/{total}
                      </span>
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-[#9E95C2]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#9E95C2]" />
                      )}
                    </div>
                  </button>

                  <div className="h-1.5 rounded-full bg-[#25184B] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: TAG_META[goal.tag].color,
                      }}
                    />
                  </div>

                  {expanded && (
                    <div className="pt-2 border-t border-[#2D1F5B] space-y-2">
                      {goal.topics.map((topic) => (
                        <div key={topic.id} className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => toggleTopic(goal.id, topic.id)}
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                              topic.done
                                ? 'bg-emerald-500 border-emerald-500'
                                : 'border-[#544685] hover:border-violet-400'
                            }`}>
                            {topic.done && <Check className="w-2.5 h-2.5 text-white" />}
                          </button>
                          <span
                            onClick={() => toggleTopic(goal.id, topic.id)}
                            className={`flex-1 text-xs cursor-pointer ${
                              topic.done ? 'line-through text-[#6B6193]' : 'text-gray-200'
                            }`}>
                            {topic.title}
                          </span>
                          {!topic.done && (
                            <button
                              type="button"
                              onClick={() => {
                                addTodo(`${goal.title}: ${topic.title}`, goal.tag, selectedDay);
                                setScheduledTopicIds((prev) => ({ ...prev, [topic.id]: true }));
                              }}
                              title={`Schedule for ${selectedDayMeta.short}`}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                                scheduledTopicIds[topic.id]
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                  : 'bg-[#221647] border-[#2D1F5B] hover:border-violet-500 text-[#C6BDE9]'
                              }`}>
                              <CalendarPlus className="w-3 h-3" />
                              {scheduledTopicIds[topic.id] ? 'Added' : selectedDayMeta.short}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteTopic(goal.id, topic.id)}
                            className="text-[#6B6193] hover:text-rose-400 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = topicInputs[goal.id]?.trim();
                          if (!val) return;
                          addTopic(goal.id, val);
                          setTopicInputs((prev) => ({ ...prev, [goal.id]: '' }));
                        }}
                        className="flex gap-2 pt-1">
                        <input
                          placeholder="Add syllabus topic..."
                          value={topicInputs[goal.id] ?? ''}
                          onChange={(e) =>
                            setTopicInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          className="flex-1 rounded-lg bg-[#0E0722] border border-[#2D1F5B] px-3 py-1.5 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold text-white cursor-pointer">
                          Add
                        </button>
                      </form>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => deleteGoal(goal.id)}
                          className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer">
                          Delete goal
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Optional Starter Syllabi */}
            <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#9E95C2]">
                Starter Syllabi (Click to Add)
              </h3>
              <div className="divide-y divide-[#2D1F5B]">
                {SYLLABUS_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => addGoalFromTemplate(tpl)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] px-1 rounded-lg transition cursor-pointer">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[tpl.tag].badgeClass}`}>
                          {TAG_META[tpl.tag].label}
                        </span>
                        <span className="text-[11px] text-[#9E95C2]">
                          {tpl.topics.length} topics
                        </span>
                      </div>
                      <p className="text-xs font-bold text-white mt-1">{tpl.title}</p>
                      <p className="text-[11px] text-[#9E95C2] truncate">{tpl.subtitle}</p>
                    </div>
                    <Plus className="w-4 h-4 text-violet-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
