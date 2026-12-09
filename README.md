# Twinn Treasures — Crafts, Gifts & More (Full-Stack Mobile App)

A complete **Customer & Admin** e-commerce mobile application built with **React Native (Expo + TypeScript)**, **Node.js**, **Express.js**, **MongoDB Atlas**, **JWT + RBAC**, **Cloudinary**, and **Socket.IO**.

## Included Catalog & Dynamic Pricing

1. **Flower Bouquets** (`Red Rose`, `White Rose`, `Yellow Rose` — Admin can toggle each color Available/Unavailable)
   - `1 Rose`: ₹49
   - `3 Roses`: ₹100
   - `5 Roses`: ₹150
   - `10 Roses`: ₹350
2. **Cards** (custom text note supported)
   - `Mini Card`: ₹49
   - `Only Text`: ₹89
   - `Custom Photo or Sticker + Text`: ₹120
   - `Photo + Sticker + Text`: ₹170
3. **Photo Frames** (rate updates dynamically by size)
   - `6x8`: ₹200
   - `12x8`: ₹2500
   - `12x18`: ₹600
   - `14x20`: ₹950
   - `16x24`: ₹1500
   - `20x30`: ₹1900
   - `24x36`: ₹2500

## Quick Start

### 1. Backend (`backend/`)
1. Copy `backend/.env.example` to `backend/.env` and set your `MONGODB_URI` (pointing to your `TwinnTreasures` Atlas database), `JWT_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Install, seed, and start:
   ```bash
   cd backend
   npm install
   npm run seed
   npm run dev
   ```
3. Run tests:
   ```bash
   npm test
   ```

### 2. Mobile (`mobile/`)
1. Copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_API_URL` (e.g., `http://10.0.2.2:5000` for Android emulator, or `http://<YOUR_PC_LAN_IP>:5000` for Expo Go on phone).
2. Install and run Expo:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
