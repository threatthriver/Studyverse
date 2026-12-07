import { Brain, Check, CheckCircle2, Download, Plus, RotateCw, Sparkles, Trash2, Upload, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { useStore } from '@/context/StoreContext';
import { STARTER_FLASHCARD_PACKS, TAG_META } from '@/data/presets';
import { SubjectTag } from '@/types/study';

const TAGS: SubjectTag[] = ['icpc', 'mit', 'math', 'school', 'health'];

function renderFormattedCardText(text: string) {
  const parts = text.split(/(`[^`]+`|\$[^$]+\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[#221647] border border-violet-500/30 font-mono text-violet-200 text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
      return (
        <span
          key={idx}
          className="px-1 mx-0.5 rounded bg-indigo-500/15 font-mono text-indigo-200 italic">
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function LabPage() {
  const {
    state,
    todayKey,
    addFlashcard,
    addFlashcardPack,
    reviewFlashcard,
    deleteFlashcard,
    addMistake,
    toggleMistakeResolved,
    deleteMistake,
  } = useStore();

  const [tab, setTab] = useState<'recall' | 'mistakes'>('recall');

  // Flashcard study & creation state
  const [flipped, setFlipped] = useState(false);
  const [cramMode, setCramMode] = useState(false);
  const [cramIndex, setCramIndex] = useState(0);
  const [cardFilter, setCardFilter] = useState<SubjectTag | 'all'>('all');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [cardTag, setCardTag] = useState<SubjectTag>('icpc');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importTag, setImportTag] = useState<SubjectTag>('icpc');
  const [convertedMistakeIds, setConvertedMistakeIds] = useState<Record<string, boolean>>({});

  // Mistake log state
  const [mistakeFilter, setMistakeFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [problem, setProblem] = useState('');
  const [cause, setCause] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [errTag, setErrTag] = useState<SubjectTag>('icpc');

  const filteredCards = useMemo(
    () => (cardFilter === 'all' ? state.flashcards : state.flashcards.filter((c) => c.tag === cardFilter)),
    [state.flashcards, cardFilter]
  );
  const dueCards = useMemo(
    () => filteredCards.filter((c) => c.nextReviewKey <= todayKey),
    [filteredCards, todayKey]
  );
  const totalReviews = useMemo(
    () => state.flashcards.reduce((sum, c) => sum + (c.reviews || 0), 0),
    [state.flashcards]
  );
  const activeQueue = cramMode ? filteredCards : dueCards;
  const activeCard = cramMode
    ? activeQueue[cramIndex % Math.max(1, activeQueue.length)] ?? null
    : dueCards[0] ?? null;

  const filteredMistakes = useMemo(() => {
    if (mistakeFilter === 'pending') return state.mistakes.filter((m) => !m.resolved);
    if (mistakeFilter === 'resolved') return state.mistakes.filter((m) => m.resolved);
    return state.mistakes;
  }, [state.mistakes, mistakeFilter]);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    addFlashcard(front, back, cardTag);
    setFront('');
    setBack('');
  };

  const handleRateCard = (rating: 'again' | 'good' | 'easy') => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, rating);
    if (cramMode) {
      setCramIndex((i) => i + 1);
    }
    setFlipped(false);
  };

  useEffect(() => {
    if (tab !== 'recall' || !activeCard) return;
    const onKey = (e: KeyboardEvent) => {
      const el = (e.target as HTMLElement)?.tagName;
      if (el === 'INPUT' || el === 'TEXTAREA' || el === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === '1') {
        handleRateCard('again');
      } else if (flipped && e.key === '2') {
        handleRateCard('good');
      } else if (flipped && e.key === '3') {
        handleRateCard('easy');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleAddMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem.trim()) return;
    addMistake(problem, errTag, cause, takeaway);
    setProblem('');
    setCause('');
    setTakeaway('');
  };

  const handleExportCsv = () => {
    if (state.flashcards.length === 0) return;
    const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = [
      'front,back,tag',
      ...state.flashcards.map((c) => `${escape(c.front)},${escape(c.back)},${c.tag}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyverse-flashcards-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportDeck = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = importText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed: { front: string; back: string }[] = [];
    for (const line of lines) {
      if (line.toLowerCase() === 'front,back,tag' || line.toLowerCase() === 'front,back') continue;
      let parts: string[] | null = null;
      if (line.includes('::')) parts = line.split('::');
      else if (line.includes('|')) parts = line.split('|');
      else if (line.includes('\t')) parts = line.split('\t');
      else if (line.includes(',')) {
        const idx = line.indexOf(',');
        parts = [line.slice(0, idx), line.slice(idx + 1)];
      }
      if (parts && parts.length >= 2) {
        const f = parts[0].trim().replace(/^"|"$/g, '');
        const b = parts[1].trim().replace(/^"|"$/g, '');
        if (f && b) parsed.push({ front: f, back: b });
      }
    }
    if (parsed.length === 0) return;
    addFlashcardPack(importTag, parsed);
    setImportText('');
    setShowImport(false);
  };

  const handleMistakeToCard = (m: (typeof state.mistakes)[number]) => {
    const cardFront = m.cause ? `${m.problem} — (${m.cause})` : m.problem;
    const cardBack = m.takeaway || m.cause || 'Review problem & key invariant';
    addFlashcard(cardFront, cardBack, m.tag);
    setConvertedMistakeIds((prev) => ({ ...prev, [m.id]: true }));
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <header className="px-5 md:px-7 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Recall & Mistake Lab
          </h1>
          <p className="text-xs text-[#9E95C2]">
            Spaced-repetition flashcards & ICPC / MIT upsolve log
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#190F36] border border-[#2D1F5B] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('recall')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'recall' ? 'bg-violet-600 text-white' : 'text-[#9E95C2] hover:text-white'
            }`}>
            Active Recall ({dueCards.length} due)
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'mistakes' ? 'bg-violet-600 text-white' : 'text-[#9E95C2] hover:text-white'
            }`}>
            Mistake Log ({state.mistakes.filter((m) => !m.resolved).length} open)
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-4 pb-10">
        {tab === 'recall' ? (
          <div className="space-y-4">
            {/* Filter & Deck Tools Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', ...TAGS] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setCardFilter(t);
                      setCramIndex(0);
                      setFlipped(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      cardFilter === t
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-[#190F36] border-[#2D1F5B] text-[#9E95C2] hover:text-white'
                    }`}>
                    {t === 'all' ? 'All Subjects' : TAG_META[t].label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#9E95C2] font-mono-tabular px-2 py-1 rounded-lg bg-[#190F36] border border-[#2D1F5B]">
                  {totalReviews} total reviews
                </span>
                <button
                  type="button"
                  onClick={() => setShowImport((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#190F36] border border-[#2D1F5B] hover:border-violet-500 text-[11px] font-bold text-[#D6CEFF] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={state.flashcards.length === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#190F36] border border-[#2D1F5B] hover:border-violet-500 disabled:opacity-40 text-[11px] font-bold text-[#D6CEFF] cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {showImport && (
              <form
                onSubmit={handleImportDeck}
                className="rounded-2xl bg-[#190F36] border border-violet-500/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-white">
                    Bulk Import Cards (one per line: <code className="text-violet-300">Front :: Back</code>, <code className="text-violet-300">Front | Back</code>, or CSV)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    className="text-xs text-[#9E95C2] hover:text-white cursor-pointer">
                    Close
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder={'Binary search invariant :: Maintain lo <= ans <= hi\nEigenvalues of symmetric matrix | Always real'}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white font-mono focus:outline-none focus:border-violet-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {TAGS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setImportTag(t)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                          importTag === t
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                        }`}>
                        {TAG_META[t].label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                    Import Cards
                  </button>
                </div>
              </form>
            )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Active Review Card */}
            <div className="xl:col-span-7 space-y-4">
              {activeCard ? (
                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded text-xs font-semibold border ${TAG_META[activeCard.tag].badgeClass}`}>
                      {TAG_META[activeCard.tag].label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCramMode((m) => !m);
                          setCramIndex(0);
                          setFlipped(false);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          cramMode
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : 'bg-[#0E0722] border-[#2D1F5B] text-[#9E95C2] hover:text-white'
                        }`}>
                        <Zap className="w-3 h-3" />
                        {cramMode ? 'Cramming All' : 'Due Only'}
                      </button>
                      <span className="text-xs text-[#9E95C2] font-mono-tabular">
                        {activeQueue.length} {cramMode ? 'total' : 'remaining today'}
                      </span>
                    </div>
                  </div>

                  <div
                    onClick={() => setFlipped((f) => !f)}
                    className="min-h-[180px] rounded-xl bg-[#0E0722] border border-[#2D1F5B] hover:border-violet-500/60 p-6 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-violet-400">
                      {flipped ? 'Answer' : 'Prompt — click to flip'}
                    </span>
                    <p className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                      {renderFormattedCardText(flipped ? activeCard.back : activeCard.front)}
                    </p>
                  </div>

                  {!flipped ? (
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer">
                      <RotateCw className="w-4 h-4" />
                      Show Answer
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleRateCard('again')}
                        className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-xs font-bold text-rose-200 cursor-pointer">
                        Again (Now)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRateCard('good')}
                        className="py-2.5 rounded-xl bg-blue-500/20 border border-blue-500/40 hover:bg-blue-500/30 text-xs font-bold text-blue-200 cursor-pointer">
                        Good ({activeCard.intervalDays === 0 ? 1 : activeCard.intervalDays * 2}d)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRateCard('easy')}
                        className="py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 hover:bg-emerald-500/30 text-xs font-bold text-emerald-200 cursor-pointer">
                        Easy ({activeCard.intervalDays === 0 ? 3 : activeCard.intervalDays * 3}d)
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-8 text-center space-y-3">
                  <Brain className="w-8 h-8 text-violet-400 mx-auto" />
                  <h2 className="text-base font-bold text-white">
                    {state.flashcards.length === 0
                      ? 'No flashcards yet'
                      : 'All caught up for today!'}
                  </h2>
                  <p className="text-xs text-[#9E95C2] max-w-sm mx-auto">
                    {state.flashcards.length === 0
                      ? 'Add your own concept cards on the right, or load an ICPC / MIT starter pack below.'
                      : `You have ${state.flashcards.length} cards scheduled in your spaced-repetition queue.`}
                  </p>
                  {state.flashcards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCramMode(true);
                        setCramIndex(0);
                        setFlipped(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                      <Zap className="w-3.5 h-3.5" />
                      Cram All {state.flashcards.length} Cards
                    </button>
                  )}
                </div>
              )}

              {/* All Cards List */}
              {filteredCards.length > 0 && (
                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#9E95C2]">
                    {cardFilter === 'all' ? 'All Cards' : `${TAG_META[cardFilter].label} Cards`} ({filteredCards.length})
                  </h3>
                  <div className="divide-y divide-[#2D1F5B] max-h-72 overflow-y-auto">
                    {filteredCards.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold text-white truncate">{c.front}</p>
                          <p className="text-[11px] text-[#9E95C2] truncate">{c.back}</p>
                          <div className="flex items-center gap-2 pt-0.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[c.tag].badgeClass}`}>
                              {TAG_META[c.tag].label}
                            </span>
                            <span className="text-[10px] text-[#9E95C2] font-mono-tabular">
                              Next: {c.nextReviewKey <= todayKey ? 'Due today' : c.nextReviewKey}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteFlashcard(c.id)}
                          className="text-[#6B6193] hover:text-rose-400 cursor-pointer p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Create Card + Starter Packs */}
            <div className="xl:col-span-5 space-y-4">
              <form
                onSubmit={handleAddCard}
                className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">Create Recall Card</h3>
                <textarea
                  rows={2}
                  placeholder="Front (Question / Proof / Complexity)..."
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white focus:outline-none focus:border-violet-500"
                />
                <textarea
                  rows={2}
                  placeholder="Back (Exact answer / intuition)..."
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white focus:outline-none focus:border-violet-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {TAGS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCardTag(t)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                          cardTag === t
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                        }`}>
                        {TAG_META[t].label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                    Add Card
                  </button>
                </div>
              </form>

              <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#9E95C2]">
                  Starter Recall Packs
                </h3>
                {STARTER_FLASHCARD_PACKS.map((pack) => (
                  <button
                    key={pack.key}
                    type="button"
                    onClick={() => addFlashcardPack(pack.tag, pack.cards)}
                    className="w-full p-3 rounded-xl bg-[#221647] border border-[#2D1F5B] hover:border-violet-500 flex items-center justify-between text-left transition cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-white">{pack.title}</p>
                      <p className="text-[11px] text-[#9E95C2]">
                        {pack.cards.length} cards · {TAG_META[pack.tag].label}
                      </p>
                    </div>
                    <Plus className="w-4 h-4 text-violet-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          </div>
        ) : (
          /* Mistake & Upsolve Log */
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-7 space-y-3">
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMistakeFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                      mistakeFilter === f
                        ? 'bg-violet-600 text-white'
                        : 'bg-[#190F36] border border-[#2D1F5B] text-[#9E95C2]'
                    }`}>
                    {f === 'pending' ? 'Needs Upsolve' : f}
                  </button>
                ))}
              </div>

              {filteredMistakes.length === 0 ? (
                <div className="rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-white">No mistakes logged here</p>
                  <p className="text-xs text-[#9E95C2]">
                    Every time you get stuck on an ICPC problem or MIT pset question, log why it
                    happened and the exact fix so you never repeat it.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMistakes.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl bg-[#190F36] border p-4 space-y-2 ${
                        m.resolved ? 'border-[#2D1F5B] opacity-70' : 'border-amber-500/35'
                      }`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => toggleMistakeResolved(m.id)}
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                              m.resolved
                                ? 'bg-emerald-500 border-emerald-500'
                                : 'border-amber-400'
                            }`}>
                            {m.resolved && <Check className="w-3 h-3 text-white" />}
                          </button>
                          <h3 className="text-sm font-bold text-white">{m.problem}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleMistakeToCard(m)}
                            title="Convert mistake into a spaced-repetition flashcard"
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                              convertedMistakeIds[m.id]
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'bg-[#221647] border-[#2D1F5B] hover:border-violet-500 text-[#D6CEFF]'
                            }`}>
                            <Sparkles className="w-3 h-3" />
                            {convertedMistakeIds[m.id] ? 'Card Added' : 'To Flashcard'}
                          </button>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${TAG_META[m.tag].badgeClass}`}>
                            {TAG_META[m.tag].label}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteMistake(m.id)}
                            className="text-[#6B6193] hover:text-rose-400 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-[#A299C7]">
                        <span className="font-bold text-rose-300">Why missed: </span>
                        {m.cause}
                      </p>
                      <p className="text-xs text-[#A299C7]">
                        <span className="font-bold text-emerald-300">Fix / Key Idea: </span>
                        {m.takeaway}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAddMistake}
              className="xl:col-span-5 rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">Log Mistake / Upsolve</h3>
              <input
                required
                placeholder="Problem / Topic (e.g., CF 1920D or 18.06 Pset 3 #4)"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
              <input
                placeholder="Root cause (e.g., missed integer overflow / wrong invariant)"
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
              <textarea
                rows={2}
                placeholder="Exact insight / rule to remember next time..."
                value={takeaway}
                onChange={(e) => setTakeaway(e.target.value)}
                className="w-full rounded-xl bg-[#0E0722] border border-[#2D1F5B] p-3 text-xs text-white focus:outline-none focus:border-violet-500"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {TAGS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setErrTag(t)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        errTag === t
                          ? 'bg-violet-600 border-violet-500 text-white'
                          : 'bg-[#221647] border-[#2D1F5B] text-[#9E95C2]'
                      }`}>
                      {TAG_META[t].label}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
