# Learnova — Full-Stack EdTech & Guided Learning Platform

**Learnova** is a full-stack online learning management platform built with the **MERN Stack** (MongoDB, Express.js, React, Node.js). It provides structured courses, a responsive 3-pane course player, interactive study tools powered by **Google Gemini AI** (with optional Groq/OpenRouter fallback), Razorpay payment checkout, Cloudinary media uploads, and an administrative management console.

---

## Key Features

### 1. Student Experience
- **Responsive Design & Light/Dark Theme**: Clean, light-first EdTech UI built with Tailwind CSS v4, dark mode toggle, mobile drawer navigation, and route-based code splitting (`React.lazy` + `Suspense`).
- **Course Catalog (`/courses`)**: Searchable, filterable catalog by category, difficulty level (`Beginner`, `Intermediate`, `Advanced`), and sort order (`Most Popular`, `Newest`, `Price`).
- **Course Detail & Razorpay Checkout (`/courses/:idOrSlug`)**: Curriculum preview, student reviews, on-demand Razorpay checkout integration, and instant course unlocking.
- **3-Pane Learning Player (`/course/:courseId/learn`)**:
  - Course module & lesson navigation tree with module quizzes.
  - Video player (YouTube, Vimeo, and Cloudinary direct video support) + article/PDF reader.
  - Per-lesson personal notes persisted to MongoDB.
  - Contextual **Lesson Study Tutor** sidebar aware of the active course and lesson.
  - Real-time progress tracking and automatic completion certificate generation at 100%.
- **Study Tools Workspace (`/ai-tools`)**: Usable by both guests and signed-in students (signed-in users have conversations, quizzes, and study plans saved to their account):
  - **Study Tutor**: 4 explanation modes (`Direct`, `Hint`, `Hinglish`, `Summary`).
  - **Interactive Quiz Generator**: Generate topic-based MCQs, select answers, check scores, and review explanations.
  - **Study Planner**: Build day-by-day study roadmaps from your goal, skill level, and daily hours.
  - **Note Summarizer**: Condense lecture transcripts or notes into summaries and key takeaways.
- **Student Dashboard & Profile (`/dashboard`, `/profile`)**: Real enrolled courses list, completed lessons count, average quiz score, active study roadmap, and editable profile/avatar.
- **Authentication & Verification**: JWT auth, email OTP verification on registration, and multi-step password reset.

### 2. Admin Console (`/admin/*`)
- **Analytics Dashboard (`/admin/dashboard`)**: Real-time MongoDB aggregations for total students, gross Razorpay revenue, active courses, enrollments, completion rate, average quiz score, and monthly growth charts.
- **Courses & Categories Manager (`/admin/courses`)**: Full CRUD for courses and categories, Cloudinary thumbnail uploads, and mobile card + desktop table views.
- **Curriculum Builder (`/admin/courses/:courseId/curriculum`)**: Manage and reorder modules and lessons (video URL/upload, text article, PDF).
- **Course Outline Builder (`/admin/ai-tools`)**: Draft structured course outlines, learning objectives, and module plans, and publish them directly as a course with modules.
- **Student & Payment Management (`/admin/students`, `/admin/payments`)**: Search students, activate/suspend accounts, and audit Razorpay order/payment logs.

---

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v6, Lucide Icons, Chart.js (`react-chartjs-2`), Axios.
- **Backend**: Node.js, Express.js, Mongoose (MongoDB), `jsonwebtoken`, `bcryptjs`, `multer`, `helmet`, `cors`, `express-rate-limit`.
- **Integrations**:
  - **AI**: Google Gemini (`@google/genai`, defaulting to `gemini-3.5-flash-lite` with `thinkingLevel: 'minimal'` and automatic fallback to `gemini-3.5-flash` / `gemini-3.6-flash`; also supports `GROQ_API_KEY` or `OPENROUTER_API_KEY`).
  - **Payments**: Razorpay SDK (Test Mode supported).
  - **Media Storage**: Cloudinary SDK (`multer` memory storage).
  - **Email**: Nodemailer (SMTP).

---

## Repository Structure

```text
Learnova AI/
├── backend/
│   ├── config/           # Database, Razorpay, Cloudinary setup
│   ├── controllers/      # Auth, Admin, Course, Category, Enrollment, Learning, Payment, Quiz, Review, AI
│   ├── middleware/       # JWT auth (protect, optionalProtect, authorize), Multer upload, error handler
│   ├── models/           # Mongoose schemas
│   ├── routes/           # Express API route definitions
│   ├── seed/             # Manual database seed runner (seedRunner.js)
│   ├── services/         # AI, Cloudinary, and Email services
│   ├── utils/            # JWT helper
│   ├── createAdmin.js    # CLI helper to create an admin account
│   └── server.js         # Express entry point
├── frontend/
│   ├── public/           # Static assets (logo.svg)
│   ├── src/
│   │   ├── components/   # Common UI (Navbar, Footer, EmptyState, LoadingSkeleton) & landing sections
│   │   ├── context/      # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/        # Public, student, and admin pages
│   │   └── services/     # Axios client (api.js)
│   ├── index.html
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Setup & Running Locally

### 1. Prerequisites
- **Node.js** v18+ (v20/22 recommended)
- **MongoDB** URI (local or MongoDB Atlas)
- **Google Gemini API Key** (`GEMINI_API_KEY` from Google AI Studio / Google Cloud) — or `GROQ_API_KEY` / `OPENROUTER_API_KEY`
- **Cloudinary** credentials (for image/video uploads)
- **Razorpay** test keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`)

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/learnova_ai
JWT_SECRET=your_secure_jwt_secret_key
JWT_EXPIRE=30d
CLIENT_URL=http://localhost:5173

# Nodemailer SMTP
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM="Learnova <no-reply@learnova.ai>"

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Razorpay Test Mode
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# AI Provider (Gemini primary; optional GROQ_API_KEY / OPENROUTER_API_KEY)
GEMINI_API_KEY=your_gemini_api_key
# GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the backend server:

```bash
npm run dev
```

*(Optional)* Seed sample data or create an admin user manually:

```bash
node seed/seedRunner.js
node createAdmin.js
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api` requests to `http://localhost:5000` (configured in `frontend/vite.config.js`).

### 4. Production Build

```bash
cd frontend
npm run build
```

Compiled static assets are written to `frontend/dist/`.

---

## Security Highlights
- Passwords hashed with `bcryptjs` (salt factor 10).
- JWT-protected student & admin endpoints (`protect`, `authorize('admin')`) plus `optionalProtect` on public-facing Study Tools.
- Account suspension enforced in `authMiddleware.js`.
- Razorpay payment signatures verified server-side with HMAC SHA256.
- Rate limiting (`express-rate-limit`), HTTP headers (`helmet`), and CORS configured via `CLIENT_URL`.
- `.env` excluded from Git via `.gitignore`.

---

## License

This project is licensed under the MIT License.
