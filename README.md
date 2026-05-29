# 🤖 AI-Powered Task & Knowledge Management System

> Full Stack AI assignment for **Future Transformation** — Full Stack AI Developer Intern role.

A production-ready MVP where admins build a knowledge base and assign tasks, while users perform AI-powered semantic search to find answers and complete their work.

---

## 🚀 Live Demo

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| User | `testuser` | `user123` |

---

## ✨ Features

### Admin
- 📊 Dashboard with real-time stats (tasks, users, documents, completion rate)
- ✅ Create, assign, delete tasks with status filtering
- 📄 Upload `.txt` / `.pdf` documents — auto-indexed for AI search
- 👥 Create and manage users with role assignment
- 📈 Analytics with top search queries + popularity bars

### User
- ✅ View assigned tasks, mark pending → completed
- 🔍 AI-powered semantic search across all documents with % match scores

### AI Search Engine
- Converts documents into vector embeddings using `sentence-transformers`
- Stores embeddings in ChromaDB with cosine similarity indexing
- Returns ranked results with similarity scores
- Runs **100% locally** — zero external LLM API calls

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI (Python 3.12) |
| Database | MySQL + SQLAlchemy ORM |
| Authentication | JWT (python-jose + bcrypt) |
| Embeddings | sentence-transformers `all-MiniLM-L6-v2` |
| Vector DB | ChromaDB (persistent local) |
| Frontend | React.js 18 + Vite |
| HTTP Client | Axios |
| Styling | Pure CSS with CSS variables |

---

## 📁 Project Structure

```
ai_task_system/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py          # /auth/login, /auth/register, /auth/users
│   │   │   ├── tasks.py         # /tasks/ CRUD + dynamic filtering
│   │   │   ├── documents.py     # /documents/ upload + delete
│   │   │   ├── search.py        # /search/ semantic search
│   │   │   └── analytics.py     # /analytics/ system stats
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings
│   │   │   ├── database.py      # SQLAlchemy engine + session
│   │   │   └── security.py      # JWT + RBAC dependencies
│   │   ├── models/
│   │   │   └── user.py          # All SQLAlchemy models
│   │   ├── schemas/
│   │   │   └── schemas.py       # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── embedding_service.py  # ChromaDB + sentence-transformers
│   │   │   └── activity_service.py   # Activity logging
│   │   └── main.py              # FastAPI app + CORS + startup
│   ├── seed.py                  # Create default admin + test user
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── admin/
    │   │   │   ├── AdminDashboard.jsx
    │   │   │   ├── AdminTasks.jsx
    │   │   │   ├── AdminDocuments.jsx
    │   │   │   ├── AdminUsers.jsx
    │   │   │   └── AdminAnalytics.jsx
    │   │   ├── user/
    │   │   │   ├── UserTasks.jsx
    │   │   │   └── UserSearch.jsx
    │   │   └── common/
    │   │       └── Layout.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx   # JWT state management
    │   ├── pages/
    │   │   └── Login.jsx
    │   ├── services/
    │   │   └── api.js            # Axios instance + interceptors
    │   ├── App.jsx               # Routes + protected route logic
    │   └── styles.css
    ├── package.json
    └── vite.config.js
```

---

## 🗄️ Database Schema

```
roles          users              tasks
──────         ──────────         ──────────────
id (PK)        id (PK)            id (PK)
name           username           title
               email              description
               hashed_password    status (pending/completed)
               is_active          assigned_to (FK → users.id)
               role_id (FK)       created_by  (FK → users.id)
               created_at         created_at
                                  updated_at

documents          activity_logs       search_logs
─────────          ─────────────       ───────────
id (PK)            id (PK)             id (PK)
title              user_id (FK)        query
filename           action              user_id (FK)
file_path          detail              created_at
content            created_at
uploaded_by (FK)
created_at
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- MySQL 8.0+

### 1. Clone the repository

```bash
git clone https://github.com/Kalyan27122003/ai-task-system.git
cd ai-task-system
```

### 2. MySQL — Create the database

Open MySQL and run:

```sql
CREATE DATABASE ai_task_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env       # Windows
# cp .env.example .env       # Mac/Linux
```

Edit `.env` and set your MySQL password:

```env
DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/ai_task_db
SECRET_KEY=your-super-secret-key-min-32-characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
CHROMA_DB_PATH=./chroma_db
UPLOAD_DIR=./uploads
```

```bash
# Seed database (creates tables + default admin + test user)
python seed.py

# Start the backend server
uvicorn app.main:app --reload --port 8000
```

Backend runs at: **http://localhost:8000**
Swagger API docs: **http://localhost:8000/docs**

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:3000**

---

## 📡 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/login` | Public | Get JWT token |
| POST | `/auth/register` | Public | Register new user |
| GET | `/auth/users` | Admin | List all users |
| GET | `/tasks/` | Any | List tasks (with filters) |
| POST | `/tasks/` | Admin | Create & assign task |
| PATCH | `/tasks/{id}` | Any | Update task status |
| DELETE | `/tasks/{id}` | Admin | Delete task |
| POST | `/documents/` | Admin | Upload & index document |
| GET | `/documents/` | Any | List all documents |
| DELETE | `/documents/{id}` | Admin | Delete document |
| POST | `/search/` | Any | Semantic search |
| GET | `/analytics/` | Admin | System analytics |

### Dynamic Filtering Examples

```
GET /tasks/?status=completed
GET /tasks/?status=pending
GET /tasks/?assigned_to=2
GET /tasks/?status=pending&assigned_to=1
```

---

## 🤖 How AI Search Works

```
User types query
      ↓
Query converted to 384-dim embedding vector
(sentence-transformers all-MiniLM-L6-v2 — runs locally)
      ↓
ChromaDB finds nearest vectors using cosine similarity
      ↓
Best matching chunk per document returned (deduplicated)
      ↓
Results ranked by similarity score (0–100%)
```

Documents are chunked into 500-word overlapping segments on upload, giving better search precision than embedding full documents.

**No external API key required** — embeddings run entirely on your machine.

---

## 🔐 RBAC Summary

| Feature | Admin | User |
|---------|:-----:|:----:|
| Create / delete tasks | ✅ | ❌ |
| Assign tasks to users | ✅ | ❌ |
| View tasks | All | Own only |
| Update task status | ✅ | Own only |
| Upload documents | ✅ | ❌ |
| View / search documents | ✅ | ✅ |
| View analytics | ✅ | ❌ |
| Manage users | ✅ | ❌ |

---

## 📋 Activity Logging

Every key action is automatically logged to `activity_logs`:

| Action | Trigger |
|--------|---------|
| `login` | User signs in |
| `task_create` | Admin creates a task |
| `task_update` | Status changes (old → new) |
| `document_upload` | Admin uploads a document |
| `search` | User performs a search |

---

## 👨‍💻 Author

**Vijay Naga Kalyan Pediredla**
Generative AI Engineer | Python Developer
📧 kalyanpediredla123@gmail.com
🔗 [linkedin.com/in/kalyan-pediredla-53166428a](https://linkedin.com/in/kalyan-pediredla-53166428a)
🐙 [github.com/Kalyan27122003](https://github.com/Kalyan27122003)