# SkillWeave AI Backend

The SkillWeave AI Backend is a robust, modular Node.js REST API providing core services for a developer collaboration and matching platform. 

## Features
- **User Authentication:** Secure JWT-based authentication with refresh-token rotation (`/forgot-password` in the frontend is currently an administrative-contact placeholder with no backend email reset endpoint).
- **Developer Profiles:** Manage skills, roles, and portfolios.
- **GitHub Integration:** Connect and showcase GitHub repositories.
- **Social Feed & Interactions:** Posts, comments, and likes.
- **AI Profile Analyzer:** Powered by Gemini AI to review skill gaps and suggest learning roadmaps.
- **AI Developer Matching:** Uses semantic scoring to match developers for collaboration based on complementary skills and shared interests.
- **Swagger Documentation:** Auto-generated API documentation.

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB (Local or MongoDB Atlas)
- **ODM:** Mongoose
- **AI Integration:** Google Gemini (`@google/genai`)
- **Testing:** Jest & Supertest

## Prerequisites
- Node.js (v18+)
- MongoDB (Running locally or MongoDB Atlas connection URI)

## Setup Instructions

1. **Install Dependencies**
   ```bash
   cd server
   npm install
   ```

2. **Environment Variables**
   Create a `.env` file in the `/server` directory (without committing secrets) and add the required keys:
   ```env
   PORT=5000
   MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/skillweave?retryWrites=true&w=majority"
   NODE_ENV=development

   JWT_SECRET="YOUR_RANDOM_ACCESS_SECRET"
   JWT_EXPIRES_IN="15m"
   JWT_REFRESH_SECRET="YOUR_RANDOM_REFRESH_SECRET"
   JWT_REFRESH_EXPIRES_IN="7d"

   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   GITHUB_TOKEN="OPTIONAL_GITHUB_TOKEN"
   CLIENT_URL="http://localhost:5173"
   # MONGO_DNS_FALLBACK=false
   ```

3. **Start the Server**
   ```bash
   # Development mode with nodemon
   npm run dev

   # Production mode
   npm start
   ```

4. **API Documentation**
   When the server is running, visit:
   `http://localhost:5000/api-docs` to interact with the API endpoints via Swagger UI.

## Testing
Run the automated test suites from `server/` (integration and E2E suites automatically target `skillweave_test`, never production `skillweave`):
```bash
npm test                   # Jest unit suites (runs with --experimental-vm-modules)
npm run test:integration   # Verify all 27 Mongoose models against skillweave_test
npm run test:e2e           # Full HTTP + Socket.IO E2E suite against skillweave_test
```

## Security
- All sensitive routes are protected by the `protect` JWT middleware.
- Global API rate limiting (`express-rate-limit` with `trust proxy: 1`) allows `500` requests / 15 minutes in production (`2000` in development); login and registration are further limited to `30` requests / 15 minutes in production (`200` in development), and AI profile analysis (`POST /api/ai/profile-analysis`) is capped at `5` requests / hour.
- Passwords are encrypted with bcrypt (`salt 10`) and excluded by default (`select: false`) and in JSON serialization.
- Mongoose schemas and Zod v4 validators enforce input bounds and prevent query injection.

## Historical Database Migration (Offline)
Migrating historical Neon PostgreSQL data and backfilling `CollaborationRequest.pairKey` are separate offline operations under `server/src/scripts/` requiring explicit `--target-db` and `--confirm-production` confirmation; neither runs automatically during startup or deployment.
