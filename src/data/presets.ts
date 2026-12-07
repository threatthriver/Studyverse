import {
  AppState,
  PlaylistOption,
  RoomCoverKey,
  SubjectTag,
} from '@/types/study';

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatDateKey(d);
}

export const TAG_META: Record<
  SubjectTag,
  { label: string; color: string; badgeClass: string }
> = {
  icpc: {
    label: 'ICPC',
    color: '#60A5FA',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/25',
  },
  mit: {
    label: 'MIT',
    color: '#C084FC',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/25',
  },
  math: {
    label: 'Math',
    color: '#FBBF24',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
  },
  school: {
    label: 'School',
    color: '#38BDF8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
  },
  health: {
    label: 'Health',
    color: '#34D399',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
  },
};

export const ROOM_COVERS: Record<RoomCoverKey, { label: string; src: string }> = {
  mountain: { label: 'Mountain Dusk', src: '/images/rooms/mountain.jpg' },
  lofi: { label: 'Lo-Fi Night Desk', src: '/images/rooms/lofi.jpg' },
  library: { label: 'Midnight Library', src: '/images/rooms/library.jpg' },
  garden: { label: 'Twilight Garden', src: '/images/rooms/garden.jpg' },
  cave: { label: 'Cosmic Cave', src: '/images/welcome-cave.png' },
  // CC0 photos from Wikimedia Commons: "Mount Fuji at sunset, March 2025",
  // "Altmünster - Pink mountain sunset", "Sunset lake 2025-04-03".
  fujiDusk: { label: 'Japanese Hills at Dusk', src: '/images/rooms/fuji-dusk.jpg' },
  alpineSunset: { label: 'Alpine Sunset', src: '/images/rooms/alpine-sunset.jpg' },
  lakeEvening: { label: 'Lake Evening', src: '/images/rooms/lake-evening.jpg' },
};

export const PLAYLISTS: PlaylistOption[] = [
  {
    id: 'pl-lofi-1',
    category: 'Lo-Fi',
    title: 'Endless Sunday Lofi Mix',
    subtitle: 'Warm vinyl crackle & mellow beats',
    coverKey: 'lofi',
    freqHz: 174,
    youtubeVideoId: 'n61ULEU7CO0',
  },
  {
    id: 'pl-lofi-2',
    category: 'Lo-Fi',
    title: 'Chill Study Beats | Instrumental',
    subtitle: 'Steady focus grooves for psets',
    coverKey: 'mountain',
    freqHz: 196,
    youtubeVideoId: '5yx6BWlEVcY',
  },
  {
    id: 'pl-classical-1',
    category: 'Classical',
    title: 'Studying Alone in the Library',
    subtitle: 'Soft strings & midnight piano',
    coverKey: 'library',
    freqHz: 220,
    youtubeVideoId: 'jgpJVI3tDbY',
  },
  {
    id: 'pl-classical-2',
    category: 'Classical',
    title: 'Dark Academia Classical',
    subtitle: 'Deep concentration conservatory mix',
    coverKey: 'garden',
    freqHz: 246,
    youtubeVideoId: '4Tr0otuiQuU',
  },
  {
    id: 'pl-ambient-1',
    category: 'Meditative Ambient',
    title: '8 Hours of Birds Singing',
    subtitle: 'Gentle morning forest breeze',
    coverKey: 'garden',
    freqHz: 261,
    youtubeVideoId: 'eKFTSSKCzWA',
  },
  {
    id: 'pl-ambient-2',
    category: 'Meditative Ambient',
    title: '1 A.M. Cosmic Focus Session',
    subtitle: 'Deep drone & soft rain texture',
    coverKey: 'cave',
    freqHz: 146,
    youtubeVideoId: '1ZYbU82GVz4',
  },
  {
    id: 'pl-jazz-1',
    category: 'Jazz',
    title: 'Cafe Jazz & Rain',
    subtitle: 'Cozy rainy window acoustics',
    coverKey: 'lofi',
    freqHz: 207,
    youtubeVideoId: 'Dx5qFachd3A',
  },
  {
    id: 'pl-synth-1',
    category: 'Synthwave',
    title: 'Midnight Code & Synth',
    subtitle: 'Late night ICPC grind energy',
    coverKey: 'mountain',
    freqHz: 164,
    youtubeVideoId: '4xDzrJKXOOY',
  },
];

export interface SyllabusTemplate {
  key: string;
  title: string;
  subtitle: string;
  tag: SubjectTag;
  targetDate: string;
  topics: string[];
}

export const SYLLABUS_TEMPLATES: SyllabusTemplate[] = [
  {
    key: 'icpc-core',
    title: 'ICPC Algorithms & Problem Solving',
    subtitle: 'Core structures, graphs, DP, math & virtual contests',
    tag: 'icpc',
    targetDate: 'Regionals Prep',
    topics: [
      'Asymptotics, Two Pointers, Binary Search & Greedy Proofs',
      'Disjoint Set Union (DSU), Fenwick Tree & Segment Tree',
      'Graphs: BFS/DFS, Topological Sort, Shortest Paths (Dijkstra/Bellman-Ford)',
      'Trees: LCA, Euler Tour, Tree DP & Centroid Decomposition',
      'Dynamic Programming: Knapsack, LIS, Bitmask DP, SOS & Digit DP',
      'Strings: KMP, Z-Algorithm, Suffix Automaton / Hashing',
      'Number Theory & Combinatorics: Modular Inverse, Sieve, CRT, Inclusion-Exclusion',
      'Network Flow: Max Flow (Dinic), Min-Cut & Bipartite Matching',
      'Complete 15 Timed Virtual Contests + Upsolve All Missed Problems',
    ],
  },
  {
    key: 'mit-cs-math',
    title: 'MIT Core Math & CS Foundation',
    subtitle: '18.06, 6.042, 6.006, 6.046 & Systems depth',
    tag: 'mit',
    targetDate: 'Self-Study Track',
    topics: [
      'MIT 18.01 / 18.02 — Single & Multivariable Calculus Problem Sets',
      'MIT 18.06 — Linear Algebra (Strang Lectures + Eigenvalues/SVD)',
      'MIT 6.042 — Mathematics for Computer Science (Proofs, Graph Theory, Probability)',
      'MIT 6.006 — Introduction to Algorithms (All Recitations & Psets)',
      'MIT 6.046 — Design and Analysis of Algorithms',
      'MIT 6.1810 / CS Systems — Build an OS / Distributed Systems Lab',
    ],
  },
  {
    key: 'math-olympiad',
    title: 'Olympiad Math & Proof Rigor',
    subtitle: 'Number theory, combinatorics, inequalities & geometry',
    tag: 'math',
    targetDate: 'Ongoing',
    topics: [
      'Proof Techniques: Induction, Extremal Principle & Invariants',
      'Combinatorics: Bijections, Generating Functions & Pigeonhole',
      'Number Theory: Lifting the Exponent, Quadratic Residues & Diophantine Eqs',
      'Algebra: Polynomials, Cauchy-Schwarz, AM-GM & Functional Equations',
      'Write clean full proofs for 3 hard problems weekly',
    ],
  },
  {
    key: 'better-student',
    title: 'College / Semester Execution',
    subtitle: 'Stay ahead of lectures, psets & exams without cramming',
    tag: 'school',
    targetDate: 'This Semester',
    topics: [
      'Review and condense lecture notes within 24 hours',
      'Start every problem set / assignment at least 4 days early',
      'Maintain a single mistake notebook for quizzes & midterms',
      'Complete weekly Sunday review and plan next week’s blocks',
    ],
  },
];

export const STARTER_FLASHCARD_PACKS: {
  key: string;
  title: string;
  tag: SubjectTag;
  cards: { front: string; back: string }[];
}[] = [
  {
    key: 'icpc-pack',
    title: 'ICPC Complexity & Patterns',
    tag: 'icpc',
    cards: [
      {
        front: "Dinic's Max Flow time complexity on general vs unit networks?",
        back: 'General: O(V²E). Unit capacity / bipartite matching (Hopcroft–Karp): O(E√V).',
      },
      {
        front: 'When should you convert a problem to 2-SAT?',
        back: 'When variables are boolean with pairwise constraints (a ∨ b) ≡ (¬a → b) ∧ (¬b → a); solve via SCC in O(V + E).',
      },
      {
        front: 'Small-to-Large Merging (DSU on Tree) complexity?',
        back: 'O(N log N) because each element moves into a strictly larger set at most log₂(N) times.',
      },
    ],
  },
  {
    key: 'mit-pack',
    title: 'MIT 18.06 & 6.006 Core',
    tag: 'mit',
    cards: [
      {
        front: 'MIT 18.06: What are the Four Fundamental Subspaces of matrix A (m×n)?',
        back: 'Column space C(A) ⊆ ℝᵐ, Nullspace N(A) ⊆ ℝⁿ (orthogonal to Row space C(Aᵀ)), and Left Nullspace N(Aᵀ) ⊆ ℝᵐ.',
      },
      {
        front: 'MIT 18.06: Geometric meaning of SVD: A = UΣVᵀ?',
        back: 'Every linear transformation rotates/reflects (Vᵀ), scales along orthogonal axes (Σ), and rotates/reflects again (U).',
      },
      {
        front: 'MIT 6.006: Master Theorem Case 2 for T(n) = aT(n/b) + Θ(n^c log^k n) when c = log_b(a)?',
        back: 'T(n) = Θ(n^c log^(k+1) n).',
      },
    ],
  },
];

export const EMPTY_STATE: AppState = {
  uid: null,
  email: null,
  displayName: '',
  initials: '',
  avatarColor: '#6366F1',
  photoUrl: null,
  bio: '',
  todos: [],
  goals: [],
  sessions: [],
  habits: [],
  dailyNotes: {},
  rooms: [],
  directoryProfiles: [],
  friends: [],
  joinedRoomIds: [],
  favoriteRoomIds: [],
  flashcards: [],
  mistakes: [],
};
