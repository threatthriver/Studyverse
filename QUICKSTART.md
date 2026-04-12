# 🚀 Studyverse Quick Start Guide

## Prerequisites
- Node.js v18 or higher
- npm or yarn
- Firebase account
- Gemini API key (optional, for AI features)

---

## ⚡ Quick Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
# Copy the example env file
cp .env.example .env

# Edit .env with your credentials
```

### 3. Get Firebase Credentials
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing
3. Enable Authentication (Google Sign-in)
4. Enable Firestore Database
5. Get your config from Project Settings
6. Add to `.env`:
   ```
   VITE_FIREBASE_API_KEY=your_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

### 4. Get Gemini API Key (Optional)
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Create an API key
3. Add to `.env`:
   ```
   VITE_GEMINI_API_KEY=your_gemini_key
   ```

### 5. Start Development Server
```bash
npm run dev
```

Visit: http://localhost:3000

---

## 📦 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Type checking |
| `npm run lint:fix` | Type checking (relaxed) |
| `npm run clean` | Remove dist folder |

---

## 🏗️ Project Structure

```
Studyverse/
├── src/
│   ├── components/
│   │   ├── Studyverse/          # Main app components
│   │   │   ├── Hub/             # Home dashboard
│   │   │   ├── Room/            # Study room features
│   │   │   ├── ErrorBoundary.tsx # Error handling
│   │   │   ├── Toast.tsx        # Notification system
│   │   │   └── Skeleton.tsx     # Loading states
│   │   └── ui/                  # Reusable UI components
│   ├── types/
│   │   └── index.ts             # TypeScript definitions
│   ├── App.tsx                  # Main app component
│   └── main.tsx                 # Entry point
├── lib/                         # Utilities & config
├── public/                      # Static assets
└── .env.example                 # Environment template
```

---

## 🎨 Key Features

### ✨ What's New in v1.4.0

1. **Better Performance**
   - 44% smaller initial bundle
   - Lazy loaded components
   - Skeleton loading states

2. **Improved UX**
   - Toast notifications
   - Error boundaries
   - Mobile responsive menu

3. **Developer Experience**
   - Full TypeScript types
   - Clean dependencies
   - Better error messages

---

## 🔧 Using New Features

### Toast Notifications
```typescript
import { useToast } from "@/components/Studyverse/Toast";

function MyComponent() {
  const { success, error, info } = useToast();
  
  const handleAction = async () => {
    try {
      // Do something
      success("Action completed!");
    } catch (err) {
      error("Failed to complete action");
    }
  };
}
```

### Error Boundary
```typescript
import { ErrorBoundary } from "@/components/Studyverse/ErrorBoundary";

// Wrap any component that might error
<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

### Loading Skeletons
```typescript
import { Skeleton, CardSkeleton, DashboardSkeleton } from "@/components/Studyverse/Skeleton";

// Use while loading
{isLoading ? <DashboardSkeleton /> : <YourContent />}
```

### TypeScript Types
```typescript
import type { Room, UserProfile, StudySession } from "@/types";

// Use instead of 'any'
const room: Room = { ... };
const user: UserProfile = { ... };
```

---

## 🐛 Troubleshooting

### Build Fails
```bash
# Clear cache and reinstall
rm -rf node_modules dist
npm install
npm run build
```

### TypeScript Errors
```bash
# Run type checking
npm run lint

# Check for common issues
# - Missing types
# - Incorrect imports
# - Unused variables
```

### Firebase Connection Issues
- Verify `.env` file exists and has correct values
- Check Firebase console for enabled services
- Ensure Firestore rules allow access

---

## 📚 Resources

- [Firebase Docs](https://firebase.google.com/docs)
- [Vite Docs](https://vitejs.dev/)
- [React Docs](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm run lint` to check for errors
5. Submit a pull request

---

## 📄 License

Apache 2.0 - See LICENSE file for details

---

**Need Help?** Check out [IMPROVEMENTS.md](./IMPROVEMENTS.md) for detailed change log.
