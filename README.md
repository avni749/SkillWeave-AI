# SkillWeave AI

SkillWeave AI is an intelligent developer community platform designed to connect software engineers through AI-powered profile analysis and strategic collaboration matching. It features a complete social feed, real-time collaboration requests, and personalized AI learning roadmaps.

## 🚀 Features

- **Authentication**: JWT-based auth with secure HTTP-only refresh cookies (`/forgot-password` is currently a static administrator-contact placeholder without a backend email-reset endpoint).
- **Developer Profiles**: Customizable profiles showcasing skills, education, experience, and direct GitHub API integration.
- **Social Feed**: Post updates, like, comment, and seamlessly follow other developers.
- **AI Profile Analyzer**: Leverages Google's Gemini AI to instantly generate personalized career roadmaps, identify skill gaps, and suggest project recommendations based on your unique profile data.
- **AI Developer Matching**: An intelligent recommendation engine that ranks potential collaborators based on complementary skills and shared project interests, complete with an AI-generated explanation of the synergy.
- **Collaboration Dashboard**: Send, receive, accept, and reject collaboration requests.

## 🛠️ Tech Stack

- **Frontend**: React.js, Vite, Tailwind CSS, React Router, Axios, Lucide React.
- **Backend**: Node.js, Express.js, Mongoose, JWT, bcryptjs.
- **Database**: MongoDB (Local or MongoDB Atlas).
- **AI Integration**: `@google/genai` (Gemini-3.5-flash).

## 📦 Local Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas cluster)
- A Gemini API Key from Google AI Studio

### 2. Backend Setup
1. Open a terminal and navigate to the `server` directory:
   ```bash
   cd server
   npm install
   ```
2. Create a `.env` file in the `server` directory (never commit real secrets):
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI="mongodb://127.0.0.1:27017/skillweave"
   JWT_SECRET="your_access_secret_key"
   JWT_EXPIRES_IN="15m"
   JWT_REFRESH_SECRET="your_refresh_secret_key"
   JWT_REFRESH_EXPIRES_IN="7d"
   GEMINI_API_KEY="your_actual_gemini_api_key"
   GITHUB_TOKEN="optional_github_personal_access_token"
   CLIENT_URL="http://localhost:5173"
   ```
3. Start the backend server:
   ```bash
   npm run dev
   ```

### 3. Testing & Quality Checks
- **Backend** (database-writing integration/E2E suites automatically target the isolated `skillweave_test` database, never production):
  ```bash
  cd server
  npm test                   # Jest unit suites
  npm run test:integration   # All 27 Mongoose models against skillweave_test
  npm run test:e2e           # Full HTTP + Socket.IO E2E suite against skillweave_test
  ```
- **Frontend**:
  ```bash
  cd client
  npm run lint               # Oxlint static analysis
  npm run build              # Vite production build check
  ```

### 4. Frontend Setup
1. Open a new terminal and navigate to the `client` directory:
   ```bash
   cd client
   npm install
   ```
2. Create a `.env` file in the `client` directory with the following variables:
   ```env
   VITE_API_URL="http://localhost:5000/api"
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## 🌍 Production Deployment

### Database (MongoDB Atlas)
1. Provision a free M0 or production cluster on MongoDB Atlas.
2. Retrieve the connection string URI.

### Backend (Render)
1. Connect your GitHub repository to Render.
2. Create a new **Web Service** with **Root Directory** set to `server`, **Build Command** set to `npm install`, and **Start Command** set to `npm start`.
3. Add the following Environment Variables in the Render Dashboard:
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: Your production MongoDB Atlas connection string
   - `JWT_SECRET`: A secure random string
   - `JWT_REFRESH_SECRET`: A secure random string
   - `GEMINI_API_KEY`: Your Gemini API key
   - `CLIENT_URL`: Your Vercel frontend origin (supports comma-separated values)
   - `GITHUB_TOKEN` *(optional)*: GitHub PAT to increase GitHub REST API rate limits
   - `MONGO_DNS_FALLBACK` *(optional)*: Disabled by default when `NODE_ENV=production`; set `true` only if the host requires public DNS fallback for Atlas SRV lookups

### Historical PostgreSQL Migration
Migrating historical Neon PostgreSQL records into MongoDB Atlas is a separate offline operation handled by `server/src/scripts/inspectMigrationConflicts.js`, `migratePostgresToMongo.js`, `verifyMigration.js`, and `backfillCollaborationPairKey.js` with explicit `--target-db` and `--confirm-production` guards. It is not executed automatically on server startup or deployment.

### Frontend (Vercel)
This project includes `client/vercel.json` configured to handle Vite React Router SPA rewrites (`/(.*) -> /index.html`).
1. Import the project into Vercel.
2. Set the **Root Directory** to `client`.
3. Vercel will automatically detect Vite. 
4. Add the following Environment Variable:
   - `VITE_API_URL`: Your production Render backend URL (e.g., `https://skillweave-api.onrender.com/api`)
5. Deploy.

---

## 📜 API Documentation
- A Swagger UI endpoint is available by default at `http://localhost:5000/api-docs` when the backend is running.
- Includes full schema definitions for `/auth`, `/profiles`, `/posts`, `/feed`, `/ai`, and `/matching`.

---

## 🔒 Security & Best Practices
- **Never expose your `.env` files** or commit them to version control.
- Cross-Origin Resource Sharing (CORS) is strictly bound to the `CLIENT_URL` in production.
- Refresh Tokens are secured via `httpOnly`, `Secure`, and `SameSite=None` attributes in production to allow seamless cross-domain authentication between Vercel and Render.
