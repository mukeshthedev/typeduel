# Multiplayer Typing Race App

A high-performance, real-time multiplayer typing race application inspired by MonkeyType. Built using the MERN stack + Socket.io + Tailwind CSS v4 + Framer Motion.

## Features
- **Real-time Multiplayer Races:** Sudden-death multiplayer racing mechanics using WebSocket via socket.io.
- **Solo Practice & Analytics:** Track your typing performance with real-time WPM, accuracy, and consistency metrics.
- **Dynamic Content:** Dynamic paragraph generation for varied typing challenges.
- **Minimalist UI:** A distraction-free, terminal-inspired user interface built with modern Tailwind CSS v4.
- **Dynamic Theming:** Seamless, animated light/dark mode theme toggling using Framer Motion.
- **Secure Authentication:** JWT Authenticated registration and secure login.
- **Zero-Setup Database:** Runs out of the box with `mongodb-memory-server` if no `DB_URI` is provided, meaning you can test it perfectly even if you don't have MongoDB installed!

## Structure
- `/backend`: Node.js, Express, Mongoose, Socket.io
- `/frontend`: React (Vite), Context API, React-Router, Tailwind CSS v4, Framer Motion

## Getting Started

From the root directory of this project, you can install everything and start both servers efficiently:

```bash
# 1. Install root dependencies (concurrently)
npm install

# 2. Start Both Servers
npm run dev
```

Alternatively, you can run them individually:

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

Check `.env.example` in the backend for configuration.

```env
PORT=5000
JWT_SECRET=supersecretdevkey
# Leave DB_URI blank to use the in-memory database simulator
DB_URI=
```
