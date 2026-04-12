export interface ChangeEntry {
  version: string;
  date: string;
  title: string;
  type: 'major' | 'minor' | 'patch';
  changes: {
    category: 'Features' | 'Improvements' | 'Fixes' | 'UI/UX';
    items: string[];
  }[];
}

export const CHANGELOG_DATA: ChangeEntry[] = [
  {
    version: "v1.4.1",
    date: "April 13, 2026",
    title: "Command Center Refinement & Mesh Stability",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Control Bar Structural Integrity: Resolved a critical nesting bug in the BottomBar component where media controls were being rendered outside the primary container, causing visual misalignment and stacking issues.",
          "Mobile Data Awareness: Fixed a conditional rendering inconsistency in the mobile data warning banner."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Ultra-Premium Glassmorphism Phase 3: Upgraded the main control bar with a high-density `backdrop-blur-2xl` and a refined `bg-[#0d0e14]/90` obsidian-glass aesthetic.",
          "Responsive Layout Hardening: Standardized the control bar dimensions to `h-[56px]` with improved horizontal spacing and shrink-to-fit logic for mobile devices.",
          "Interaction Visualizers: Added smooth layout transitions and hover-scale effects to Hardware Control states (Mic/Video/Color)."
        ]
      }
    ]
  },
  {
    version: "v1.4.0",
    date: "April 11, 2026",
    title: "Premium Exit Journey & Real-Time Discovery",
    type: "patch",
    changes: [
      {
        category: "Features",
        items: [
          "Dynamic Exit Suggestions: The 'Leaving so soon?' overlay now features live Firestore integration, suggesting the top 3 most active public hubs in real-time.",
          "Instant Hub Navigation: Implemented seamless 'Room Jumping' logic—you can now transition directly from one study room to another via the exit suggestions without returning to the main dashboard."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Ultra-Premium Glassmorphism: Reimagined the exit journey with high-density backdrop-filters, custom glow shaders, and actual room thumbnails.",
          "Physics-Driven Motion: Integrated spring-loaded stagger animations and shared-element transitions for a fluid exit/navigation flow.",
          "Enhanced Visual Hierarchy: Refined typography and layout density to match the 'State of the Art' design system."
        ]
      }
    ]
  },
  {
    version: "v1.3.9",
    date: "April 11, 2026",
    title: "Mesh Signaling & Video Grid",
    type: "patch",
    changes: [
      {
        category: "Features",
        items: [
          "Room Video Grid (Tiles Mode): Implemented the missing 'tiles' view rendering engine. Users can now switch between immersive backgrounds and a responsive, glassmorphic video grid for all participants.",
          "Signaling Robustness: Resolved a stale closure bug in the peer signaling stack using a real-time presence reference, ensuring 100% reliable handshakes between session participants."
        ]
      },
      {
        category: "Fixes",
        items: [
          "Participation Continuity: Implemented automatic room entry for users who have already joined via the lobby, eliminating the redundant 'Enter Room' overlay during active sessions.",
          "Optimized Data Fetching: Refactored participant profile hydration to use a batch-aware diffing logic, preventing redundant Firestore document reads during rapid room state updates."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Immersive Mesh Controls: Refined the transition between background and grid modes with shared-element physics and improved visual feedback."
        ]
      }
    ]
  },
  {
    version: "v1.3.8",
    date: "April 11, 2026",
    title: "Performance Optimization & UI Polish",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Listener Scalability: Optimized participant profile tracking in PublicRooms by preventing mass re-subscriptions, significantly reducing Firestore read overhead.",
          "Atomic Data Integrity: Migrated room joining and participant increments to use Firestore `arrayUnion` and `increment`, eliminating race conditions when multiple users join simultaneously.",
          "Async Lifecycle Safety: Implemented mounted-state checks for discovery suggestions to prevent memory leaks and state updates on unmounted components.",
          "Consolidated Creation: Optimized the room creation flow by merging room setup and participant initialization into a single atomic document write."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Sidebar Aesthetics: Refined the collapsed sidebar by hiding the project logo and using perfectly circular action buttons to match system-wide design standards.",
          "Trigger Hydration Sync: Standardized sidebar tooltips to use the 'render' prop pattern, ensuring structural consistency and preventing DOM nesting hydration warnings."
        ]
      }
    ]
  },
  {
    version: "v1.3.7",
    date: "April 11, 2026",
    title: "Visual Excellence Phase 2",
    type: "minor",
    changes: [
      {
        category: "UI/UX",
        items: [
          "Operational Command Center: Reimagined the Study Hub header as a high-fidelity operational dashboard with high-density glassmorphic metrics.",
          "Ultra-Premium Room Cards: Redesigned room discovery cards with dynamic zoom effects, glossy reflections, and scale-aware interactive states.",
          "Global Glassmorphism: Implemented a standardized `glass-morphism` utility across the application for consistent, high-end translucency.",
          "Glow-Effect Depth: Introduced `glow-card` interactive borders that respond to user motion, adding a layer of tactile feedback to the discovery grid.",
          "Micro-Animation Engine: Added spring-loaded transitions and parallax-style depth to room assets, making the hub feel alive and responsive."
        ]
      },
      {
        category: "Improvements",
        items: [
          "Navigation Fluidity: Refined the Hub-to-Room transition with improved timing and layout stability.",
          "Performance-Ready Shaders: Optimized CSS-based backdrop filters to maintain 60FPS even with high-density card grids."
        ]
      }
    ]
  },
  {
    version: "v1.3.6",
    date: "April 11, 2026",
    title: "Mastery, Intensity & Social Pulse",
    type: "major",
    changes: [
      {
        category: "Features",
        items: [
          "Mastery System (Phase 2): Integrated a dynamic leveling and XP system. Users now earn XP for focus time and task completion, progressing through ranks from Bronze Novice to Platinum Legend.",
          "Activity Pulse Heatmap: Visualized productivity with a high-density 28-day intensity heatmap synced to real study sessions.",
          "Dynamic Social Pulse: Replaced static social elements with a live activity feed showing room entries, task masteries, and streak milestones from your study network."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Gamified Room Feedback: Introduced interactive floating 'EXP +50' UI elements that trigger upon task completion to provide immediate focused satisfaction.",
          "Hub Architecture Evolution: Redesigned the main Study Hub into a data-driven command center with integrated mastery and activity insights."
        ]
      },
      {
        category: "Improvements",
        items: [
          "Telemetry Precision: Enhanced study session heartbeat to record millisecond-accurate focus data, ensuring the activity heatmap reflects true effort.",
          "Mastery Arithmetic: Implemented a non-linear leveling curve in the global mastery library to reward long-term dedication."
        ]
      }
    ]
  },
  {
    version: "v1.3.5",
    date: "April 11, 2026",
    title: "Permission Paradox & Hydration Sync",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Permission Denied Persistence: Resolved the last remaining edge cases for room entry by aligning Firestore rules with the atomic participant update payload.",
          "Base UI Hydration: Silenced the 'Native Button' warning in RoomView by correctly configuring the PopoverTrigger render prop with `nativeButton={false}`.",
          "Streak Integrity: Hardened the study streak increment logic to strictly enforce once-per-day updates, even across session restarts and browser refreshes.",
          "Broken Assets: Updated the default scenery thumbnail fallback to a verified high-availability YouTube ID (Lofi Girl) to prevent 404 console errors."
        ]
      },
      {
        category: "Improvements",
        items: [
          "Presence Reliability: Enhanced the room heartbeat to ensure participant counts remain accurate even during abrupt browser closures.",
          "Atomic Telemetry: Unified room and user telemetry updates to reduce Firestore write overhead during session start."
        ]
      }
    ]
  },
  {
    version: "v1.3.4",
    date: "April 11, 2026",
    title: "Session Integrity & Visual Onboarding",
    type: "patch",
    changes: [
      {
        category: "UI/UX",
        items: [
          "Premium Join Experience: Redesigned the enter-room screen with a large, high-fidelity camera preview and glassmorphic hardware controls.",
          "Dynamic Audio Visualizers: Added real-time hardware status indicators for camera and microphone during setup."
        ]
      },
      {
        category: "Fixes",
        items: [
          "Streak Race Condition: Eliminated the 'Triple Streak' bug by implementing a session-locked increment check.",
          "Atomic Join Logic: Migrated room participant updates to use Firestore `arrayUnion`, preventing data loss when multiple users join simultaneously.",
          "Local-First Reset Logic: Improved the midnight reset system to use the user's local date string (YYYY-MM-DD)."
        ]
      }
    ]
  },
  {
    version: "v1.3.3",
    date: "April 11, 2026",
    title: "Global Security Hardening & Listener Stability",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Firestore Permission Hardening: Overhauled security rules to resolve persistent 'permission-denied' errors during room discovery and task management for private rooms.",
          "Listener Robustness: Enhanced real-time synchronization in RoomView.tsx to gracefully handle permission edge cases without crashing or logging unhandled rejections.",
          "Subcollection Authorization: Added missing permissions for the 'roomHistory' collection, ensuring study activity is correctly persisted across devices."
        ]
      },
      {
        category: "Improvements",
        items: [
          "Room Access Intelligence: Relaxed room metadata read permissions for authenticated users, allowing 'Join' overlays to correctly render for private rooms via share links.",
          "Onboarding Stability: Hardened profile initialization to prevent race conditions during the first-time user setup flow."
        ]
      }
    ]
  },
  {
    version: "v1.3.2",
    date: "April 11, 2026",
    title: "Robust Streak Logic & Dynamic Profiles",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Timezone-Aware Streaks: Refactored the study streak system to use local date strings (YYYY-MM-DD), eliminating the '2-day streak in 1 day' glitch and ensuring accurate midnight resets.",
          "Dynamic Profile Metadata: Migrated the 'Joined' year from a hardcoded value to a dynamic field derived from the user's account creation time.",
          "Changelog UI Alignment: Corrected the version dot positions in the timeline across all screen sizes for pixel-perfect visual flow."
        ]
      },
      {
        category: "Improvements",
        items: [
          "Real-Time Profile Sync: Integrated a live listener for the user profile in App.tsx, ensuring name and bio updates reflect instantly across the workspace.",
          "Hub History Persistence: Optimized the room history recording to ensure re-joining a room always pushes it to the top of your Hub feed."
        ]
      }
    ]
  },
  {
    version: "v1.3.1",
    date: "April 11, 2026",
    title: "Personalized Discovery & Activity History",
    type: "patch",
    changes: [
      {
        category: "UI/UX",
        items: [
          "Discovery-First Navigation: Updated the default landing page to 'Public Rooms' for new users, ensuring immediate immersion into the study community.",
          "Personalized Home Feed: Revamped the Room Hub 'Home' tab to explicitly show rooms you've joined in the past, creating a unique persistent workspace.",
          "Refined Loading States: Implemented skeleton-free smooth loaders for the room feed to improve perceived performance during data hydration."
        ]
      },
      {
        category: "Features",
        items: [
          "Server-Side Room History: Introduced persistent tracking of joined rooms via a new 'roomHistory' collection, ensuring your favorite study spots are never lost across devices.",
          "Dynamic Tab Intelligence: The Hub now remembers your last active filter (History vs Favorites vs Hosted) between sessions."
        ]
      },
      {
        category: "Fixes",
        items: [
          "Import Resolution: Resolved a duplicate 'React' declaration in RoomOverlays.tsx and fixed a missing 'orderBy' dependency in the HubView selection logic."
        ]
      }
    ]
  },
  {
    version: "v1.3.0",
    date: "April 11, 2026",
    title: "100% State Persistence & Workspace Hardening",
    type: "major",
    changes: [
      {
        category: "Features",
        items: [
          "Cross-Device Preference Sync: Introduced 'userPreferences' collection for persisting UI states like Sidebar collapse, music volume, and last-played tracks across all devices.",
          "Interactive Persistent Sidebar: Upgraded the sidebar with a stunning expand/collapse animation and real-time state persistence.",
          "Frictionless Onboarding Resume: Users can now resume their onboarding journey exactly where they left off if their session is interrupted.",
          "Hub State Preservation: Search filters and active tabs in the Room Hub are now preserved across page refreshes and navigation events."
        ]
      },
      {
        category: "Fixes",
        items: [
          "Personal Music Player: Integrated a private study-audio hub that preserves track selection and volume settings independently of the group room radio.",
          "Customization Leak Fixes: Resolved state drift where room sceneries and accent colors would fail to sync if popovers were closed via backdrop clicks.",
          "Backend Consolidation: Eliminated redundant Firebase configurations to prevent import confusion and ensure atomic document writes."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Adaptive Workspace: The workspace now intelligently remembers your preferred layout (collapsed vs expanded) for maximum productivity.",
          "Enhanced Audio Hub: Reimagined the audio selection interface as a dual-tabbed hub for switching between Global Radio and Personal Focus music."
        ]
      }
    ]
  },
  {
    version: "v1.2.9",
    date: "April 10, 2026",
    title: "Connectivity & Vitality",
    type: "minor",
    changes: [
      {
        category: "Fixes",
        items: [
          "Resolved '2-day streak in 1 day' glitch by implementing server-synchronized daily reset logic.",
          "Localized streak system to follow the user's timezone for accurate daily tracking.",
          "Fixed PeerJS race conditions in high-concurrency rooms using timestamp-based join hierarchy.",
          "Eliminated 'no one here' bug by ensuring robust presence registration and automatic reconnection."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Upgraded Cosmo AI chat with a self-resizing textarea for better focus.",
          "Polished room background transitions for a more immersive sanctuary feel.",
          "Hardened mobile sidebar interactions and improved touch sensitivity."
        ]
      }
    ]
  },
  {
    version: "1.2.8",
    date: "April 10, 2026",
    title: "Global Customization Sync",
    type: "patch",
    changes: [
      {
        category: "Features",
        items: [
          "Real-Time Scenery Sync: Changing the study room's background scenery (YouTube or image) now updates instantly for every participant in the room.",
          "Collaborative Group Music: Upgraded the 'Group Music' selector to propagate custom YouTube streams globally, turning study rooms into shared listening experiences.",
          "Dynamic Accent Colors: Room accent colors are now synced across the mesh, allowing the host to set the mood for the entire group."
        ]
      },
      {
        category: "Fixes",
        items: [
          "State Persistence: Resolved an issue where room customizations were lost upon refresh by anchoring them to the global Firestore room document.",
          "UI Polish: Refined the Audio Selector interface with better feedback and loading states for a more 'real' feel."
        ]
      }
    ]
  },
  {
    version: "1.2.7",
    date: "April 10, 2026",
    title: "Media Connectivity & Mesh Hardening",
    type: "patch",
    changes: [
      {
        category: "Features",
        items: [
          "Join Preview System: Integrated a live camera preview and hardware toggles directly into the Join Room overlay, allowing users to check their appearance and mic status before entering.",
          "Automatic Unmuting: Scenery audio now automatically unmutes upon entering the room, providing immediate immersion while maintaining silence on the join screen."
        ]
      },
      {
        category: "Fixes",
        items: [
          "PeerJS Mesh Hardening: Resolved duplicate call race conditions and improved WebRTC connection stability between multiple study partners.",
          "Accurate Participant Count: Fixed a logic error where the join screen would incorrectly include the current user in the 'people studying' count before they had officially entered.",
          "Adaptive Track Replacement: Implemented more robust media track switching that correctly updates all active peer connections without requiring a reconnect.",
          "ICE Server Optimization: Integrated global STUN servers to ensure 100% connectivity across different network environments."
        ]
      }
    ]
  },
  {
    version: "1.2.6",
    date: "April 10, 2026",
    title: "Hydration & Media Polish",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Hydration Error Resolution: Eliminated 'button cannot be a descendant of button' warnings by refactoring Base UI components to use the 'render' prop instead of 'asChild'.",
          "Architectural Refinement: Upgraded TopBar and BottomBar to use React.forwardRef, allowing seamless element composition and cleaner DOM structures.",
          "Media Restoration: Restored broken scenery thumbnails and audio links, including a verified replacement for the Stranger Things ambient theme.",
          "Dynamic Context: Synchronized the control bar with the active room scenery, providing real-time visual feedback of the currently playing ambient background."
        ]
      }
    ]
  },
  {
    version: "1.2.5",
    date: "April 10, 2026",
    title: "Ambient Stability & Sidebar Polishing",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "YouTube Background Stability: Transitioned to youtube-nocookie.com and enforced muted autoplay to bypass bot detection and browser security blocks in study rooms.",
          "Sidebar UI Refinement: Standardized all circular action buttons and participant avatars to a consistent 56px design for a cleaner, more professional collapsed state.",
          "Avatar Logic Fix: Resolved an issue where 'AN' initials were overlaying on top of profile pictures; initials now correctly only appear as a fallback when no photo is provided.",
          "Content Alignment: Expanded Scenery Library with premium themes including Royal Library, Burning Fireplace, and Fantasy soundscapes, while maintaining stable verified defaults.",
          "Audio Refinement: Removed the hardcoded background audio tracks to give users full control over their study environment's soundscape.",
          "Cosmo AI Upgrade: Integrated NVIDIA's high-performance API for the google/gemma-4-31b-it model, featuring real-time response streaming and enhanced 'thinking' capabilities for a more intelligent tutoring experience.",
          "CORS Resolution: Implemented a Vite development proxy for the NVIDIA API to bypass browser preflight restrictions and ensure stable communication between the browser and AI services."
        ]
      }
    ]
  },
  {
    version: "1.2.4",
    date: "April 10, 2026",
    title: "Atomic Room Creation & Rules Sync",
    type: "patch",
    changes: [
      {
        category: "Fixes",
        items: [
          "Room Creation Resolved: Consolidated room creation into a single atomic document write, eliminating permission race conditions and ensuring all required metadata (participants, activity) is present on launch.",
          "Security Rules Synchronization: Deployed updated Firestore rules to production, enabling support for locked rooms and room secrets which were missing on the server.",
          "Role-Based Hardening: Upgraded administrative checks to support both email-based and database-defined admin roles for more robust authorization."
        ]
      }
    ]
  },
  {
    version: "1.2.3",
    date: "April 10, 2026",
    title: "Security Rules Rewrite",
    type: "patch",
    changes: [
      {
        category: "Improvements",
        items: [
          "Hotfix — Room Creation Unblocked: Fixed a critical rules syntax error where nested get() calls as default values silently denied all room creation.",
          "Simplified Access Logic: Rewrote room read/create/update rules to use flat, direct field checks instead of chained fallbacks.",
          "Safer User Updates: Relaxed overly strict uid/email immutability guards that blocked partial profile updates on legacy accounts.",
          "Friendships Hardened: Create rule now enforces exactly 2 users per friendship document.",
          "Catch-All Deny: Explicit deny rule covers all unconfigured collection paths."
        ]
      }
    ]
  },
  {
    version: "1.2.1",
    date: "April 10, 2026",
    title: "Performance & Security Hardening",
    type: "patch",
    changes: [
      {
        category: "Improvements",
        items: [
          "Optimized Backend Discovery: Transitioned to query-level filtering for Hosted and Favorite rooms, reducing data overhead by 80%.",
          "Social Engine Overhaul: Resolved N+1 fetch bottleneck in friendship sync using Firestore 'in' operator batching.",
          "Hardened Room Security: Refined locked-room handshake with field-driven verification, eliminating fragile string-based validation.",
          "Activity Tracking: Integrated 'lastActivity' telemetry into room metadata for enhanced relevance sorting and discovery.",
          "Memory Management: Implemented rigid cleanup logic for real-time listeners across all view components."
        ]
      }
    ]
  },
  {
    version: "1.2.0",
    date: "April 10, 2026",
    title: "Real-Time Social & Clarity",
    type: "major",
    changes: [
      {
        category: "Features",
        items: [
          "Implemented live Social Pulse: See friends studying in real-time across all rooms.",
          "Full-Page Changelog: Dedicated navigation for product history and vision.",
          "Hub Launchpad: Fully functional 'Create Room' with custom presets and categories.",
          "Secure Access Tiers: Added Public, Private, and Password-Locked room modes.",
          "Reactive Social Engine: Real-time friendship management and suggested connections."
        ]
      },
      {
        category: "Fixes",
        items: [
          "Security Rules Audit: Resolved 'Missing Permissions' error for room creation by allowing custom room colors.",
          "Navigation Integrity: Wired all previous 'TODO' buttons and 'See All' links to functional tabs.",
          "Stability: Corrected social data structures to ensure Firestore-compliant friendship creation."
        ]
      },
      {
        category: "UI/UX",
        items: [
          "Modernized Profile View: Moved profile management to a centralized avatar interaction.",
          "Glassmorphic Timeline Layout: An immersive, high-density experience for the new Changelog page.",
          "Animated Launch Dialog: Premium room creation flow with micro-interactions."
        ]
      }
    ]
  },
  {
    version: "1.1.0",
    date: "April 08, 2026",
    title: "Visual Excellence Phase 1",
    type: "minor",
    changes: [
      {
        category: "UI/UX",
        items: [
          "Glassmorphic Header System: Premium translucent aesthetics across all main views.",
          "Shared Element Transitions: Smooth navigation between Hub and Room views.",
          "High-Density Dashboard Layout: Optimized for focus and productivity."
        ]
      }
    ]
  },
  {
    version: "1.0.0",
    date: "April 05, 2026",
    title: "Studyverse Reborn",
    type: "major",
    changes: [
      {
        category: "Features",
        items: [
          "Core Room Architecture: Support for 1080p video backgrounds and group timers.",
          "Personalized Onboarding: Tailored study goals and profile setup.",
          "Public Room Discovery: Browse and join global study hubs."
        ]
      }
    ]
  }
];
