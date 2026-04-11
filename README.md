# 🌌 Studyverse: Your Ultimate Virtual Study Space

<div align="center">
  <img src="https://raw.githubusercontent.com/threatthriver/Studyverse/master/public/logo.png" width="128" alt="Studyverse Logo" />
  <h3>The most aesthetic, real-time collaborative study platform.</h3>
  <p>
    <b>Virtual Rooms</b> • <b>Sync Timers</b> • <b>Cosmo AI</b> • <b>Mastery System</b>
  </p>
</div>

---

## ✨ Features

- **🌐 Live Collaborative Rooms**: Join public or private study spaces with real-time participation tracking.
- **⏱️ Dual-Mode Timers**: Choose between **Group Mode** (synchronized for everyone in the room) or **Personal Mode** for your own pace.
- **🎨 Universal Ambient Themes**: Change the room's scenery or accent color, and see the atmosphere shift for every participant instantly.
- **📈 Productivity Visualization**: Real-time activity heatmaps, study streaks, and detailed focus metrics.
- **🎮 Gamified Mastery**: Level up your productivity with a built-in mastery system and dynamic badges.
- **🤖 Cosmo AI**: Your personal study assistant integrated directly into the workspace for insights and help.
- **🪟 Real-time Chat & Video**: Stay connected with fellow students via low-latency PeerJS-powered communication.

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [Firebase account](https://firebase.google.com/) for backend services.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/threatthriver/Studyverse.git
   cd Studyverse
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment:**
   Create a `.env` file and add your Firebase and Gemini credentials.

4. **Run Dev Server:**
   ```bash
   npm run dev
   ```

## 🚀 Deployment

### Vercel (Recommended)

This project is optimized for deployment on Vercel. 

1. **Connect your GitHub Repository** to Vercel.
2. **Environment Variables**: Add your `GEMINI_API_KEY` and Firebase configuration to the Vercel dashboard.
3. **Routing**: The `vercel.json` included in this repo handles SPA routing and API proxying automatically.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS (Vanilla Engine)
- **Animations**: Motion (Framer Motion)
- **Backend**: Firebase (Firestore, Auth, Hosting)
- **Real-time**: Firebase onSnapshot & PeerJS
- **Typography**: Geist Variable Fonts

---

## 📜 Changelog

Keep track of the latest updates in our [Changelog](src/data/changelog.ts). We are currently on **v1.3.5**.

---

<div align="center">
  Developed with ❤️ by <a href="https://github.com/threatthriver">threatthriver</a>
</div>
