# Structural PE Prep — Implementation Plan

Complete the project in this order. Each step is self-contained and builds on the previous.

---

## Local testing with Docker

The project ships with a full Docker Compose setup. Use this to run everything locally after any change:

```bash
cd /mnt/c/repos/structural-pe-prep
docker-compose up --build
```

- Frontend: `http://localhost` (nginx on port 80, proxies `/api/` and `/static/` to the backend)
- Backend API: internal only (no exposed port) — all traffic routes through nginx

On first boot `entrypoint.sh` runs `alembic upgrade head` then `python -m app.seed`, creating the SQLite database and inserting the 5 seed questions automatically.

To wipe the database and start fresh:
```bash
docker-compose down -v   # removes the db_data volume
docker-compose up --build
```

---

## Step 1: Fix the Timer display bug — `frontend/src/components/exam/Timer.tsx`

**Problem:** `remaining` is a `useRef`, so mutating `remaining.current` inside `setInterval` never triggers a re-render. The display values (`displayMinutes`, `displaySeconds`, `isLow`) are computed once at mount and stay frozen.

**Fix:** Replace `useRef` with `useState` for the countdown value.

```tsx
import { useEffect, useState } from 'react'

interface Props {
  totalSeconds: number
  onExpire: () => void
  onTick?: (remaining: number) => void
}

export default function Timer({ totalSeconds, onExpire, onTick }: Props) {
  const [remaining, setRemaining] = useState(totalSeconds)

  useEffect(() => {
    setRemaining(totalSeconds)
    const id = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1
        onTick?.(next)
        if (next <= 0) {
          clearInterval(id)
          onExpire()
        }
        return next
      })
    }, 1000)
    return () => clearInterval(id)
  }, [totalSeconds, onExpire, onTick])

  const displayMinutes = Math.floor(remaining / 60)
  const displaySeconds = remaining % 60
  const isLow = remaining < 300

  return (
    <div className={`font-mono text-lg font-bold tabular-nums ${isLow ? 'text-red-600' : 'text-gray-700'}`}>
      {String(displayMinutes).padStart(2, '0')}:{String(displaySeconds).padStart(2, '0')}
    </div>
  )
}
```

**Key concepts:** `useState` setter receives the previous value so the closure never captures a stale ref; `clearInterval` inside the setter is safe because `id` is in scope via closure.

---

## Step 2: Fix fire-and-forget answer submission — `frontend/src/pages/Exam.tsx` ~line 68

**Problem:** `submitAnswer(...).catch(() => null)` silently swallows network errors. If a request fails, the answer is not persisted and the exam score will be wrong at submission.

**Fix:** Queue failed submissions and retry on next interaction, or at minimum surface errors. Simplest safe fix: retry once with a small delay before giving up, and warn the user if submission ultimately fails.

```tsx
const handleSelect = async (ans: string) => {
  if (!sessionId || !currentQuestion) return
  setSelectedAns(ans)
  recordAnswer(currentQuestion.id, ans)
  const timeSpent = Math.round((Date.now() - questionStartRef.current) / 1000)

  try {
    await submitAnswer(sessionId, {
      question_id: currentQuestion.id,
      selected_ans: ans,
      time_spent_sec: timeSpent,
    })
  } catch {
    // Retry once after 2s; a second failure is non-blocking in practice mode
    // but the user should know in exam mode
    setTimeout(() => {
      submitAnswer(sessionId, {
        question_id: currentQuestion.id,
        selected_ans: ans,
        time_spent_sec: timeSpent,
      }).catch(() => {
        console.warn(`Answer for question ${currentQuestion.id} could not be persisted`)
      })
    }, 2000)
  }
}
```

**Key concepts:** The backend already guards against duplicate answers (`Already answered this question` 400), so the retry is idempotent — safe to call twice.

---

## Step 3: Add static image directory and placeholder diagrams — `backend/static/images/`

**Problem:** Two seed questions reference `image_path` values (`footing_diagram_1.png`, `column_kfactor_1.png`) but the `backend/static/` directory does not exist. FastAPI will throw a startup error when it tries to mount it.

**Fix (two parts):**

### 3a — Create the directory and mount placeholder images

```bash
mkdir -p backend/static/images
# Drop actual diagram images here, or use placeholders for now:
# footing_diagram_1.png — 5x5 footing cross-section with depth labels
# column_kfactor_1.png — pinned-base fixed-top column boundary condition sketch
```

### 3b — Make `StaticFiles` fault-tolerant in `backend/main.py`

The current code crashes at startup if `static/` doesn't exist. Wrap the mount:

```python
import os
from fastapi.staticfiles import StaticFiles

# After app is constructed:
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")
```

**Key concepts:** `os.makedirs(..., exist_ok=True)` is idempotent — safe to run on every startup regardless of whether the directory was pre-created.

---

## Step 4: Add input validation to session creation — `backend/app/schemas/session.py`

**Problem:** `mode` is typed as `str` with no constraint, so `mode="garbage"` is accepted. `question_count` has no min/max bounds — a value of 0 or 9999 produces confusing behavior.

**Fix:**

```python
from typing import Literal, Optional
from pydantic import BaseModel, Field


class SessionCreate(BaseModel):
    mode: Literal["practice", "exam"]
    topic_filter: Optional[list[str]] = None
    time_limit: Optional[int] = Field(None, gt=0)  # seconds; None for practice
    question_count: int = Field(10, ge=1, le=40)
```

**Key concepts:** `Literal` gives an enum-style constraint with no extra import; Pydantic `Field(ge=1, le=40)` generates a 422 with a clear error message automatically.

---

## Step 5: Add rate limiting to auth endpoints — `backend/app/routers/auth.py`

**Problem:** `/api/auth/register` and `/api/auth/login` have no rate limiting. An attacker can brute-force passwords or enumerate usernames at full speed.

**Fix:** Add `slowapi` (the FastAPI-native rate limiter) and apply a per-IP limit.

### 5a — Add dependency

```
# requirements.txt — add:
slowapi==0.1.9
```

### 5b — Wire up the limiter in `backend/main.py`

```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
```

### 5c — Apply limits in `backend/app/routers/auth.py`

```python
from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request

limiter = Limiter(key_func=get_remote_address)

@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def register(request: Request, body: UserRegister, db: Session = Depends(get_db)):
    ...

@router.post("/login", response_model=TokenOut)
@limiter.limit("20/minute")
def login(request: Request, body: UserLogin, db: Session = Depends(get_db)):
    ...
```

**Key concepts:** `request: Request` must be the first parameter for slowapi to inject it. Limits are per remote IP.

---

## Step 6: Eliminate duplicate results fetch — `frontend/src/pages/Results.tsx` and `frontend/src/pages/Exam.tsx`

**Problem:** After `completeSession()` succeeds in `Exam.tsx`, the `SessionResult` payload is returned and immediately discarded. `Results.tsx` then fetches the same data again via `getResults()`. This is two round-trips for the same data.

**Fix:** Pass the result through navigation state.

### 6a — `frontend/src/pages/Exam.tsx` ~line 92

```tsx
const handleSubmitExam = async () => {
  if (!sessionId) return
  setPhase('submitting')
  try {
    const result = await completeSession(sessionId)
    navigate(`/results/${sessionId}`, { state: { result } })
  } catch {
    navigate(`/results/${sessionId}`)
  }
}
```

### 6b — `frontend/src/pages/Results.tsx` ~line 18

```tsx
import { useParams, Link, useLocation } from 'react-router-dom'

export default function Results() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const location = useLocation()
  const [result, setResult] = useState<SessionResult | null>(
    (location.state as { result?: SessionResult })?.result ?? null
  )
  const [loading, setLoading] = useState(!result)

  useEffect(() => {
    if (result || !sessionId) return  // skip fetch if we already have the data
    getResults(Number(sessionId))
      .then(setResult)
      .finally(() => setLoading(false))
  }, [sessionId])
  // ... rest unchanged
```

**Key concepts:** `navigate(path, { state })` passes data without URL encoding; `useLocation().state` retrieves it on arrival. Navigating directly to the URL (bookmark/refresh) falls back to the API fetch gracefully.

---

## Step 7: Add pytest tests — `backend/tests/`

**Problem:** `pytest` and `pytest-asyncio` are in `requirements.txt` but there are no test files. Core business logic is untested.

**Setup:**

```bash
mkdir -p backend/tests
touch backend/tests/__init__.py
touch backend/tests/conftest.py
```

### 7a — `backend/tests/conftest.py`

```python
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.dependencies import get_db
from main import app

TEST_DB_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(bind=engine)


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def auth_headers(client):
    client.post("/api/auth/register", json={
        "email": "test@example.com",
        "username": "testuser",
        "password": "password123",
    })
    resp = client.post("/api/auth/login", json={
        "email": "test@example.com",
        "password": "password123",
    })
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
```

### 7b — `backend/tests/test_auth.py`

Cover: register, duplicate email, duplicate username, login, wrong password, `/me`.

```python
def test_register_success(client):
    r = client.post("/api/auth/register", json={
        "email": "a@b.com", "username": "alice", "password": "pass1234"
    })
    assert r.status_code == 201
    assert "access_token" in r.json()


def test_register_duplicate_email(client):
    body = {"email": "a@b.com", "username": "alice", "password": "pass1234"}
    client.post("/api/auth/register", json=body)
    r = client.post("/api/auth/register", json={**body, "username": "alice2"})
    assert r.status_code == 400


def test_login_wrong_password(client, auth_headers):
    r = client.post("/api/auth/login", json={"email": "test@example.com", "password": "wrong"})
    assert r.status_code == 401


def test_me(client, auth_headers):
    r = client.get("/api/auth/me", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["email"] == "test@example.com"
```

### 7c — `backend/tests/test_sessions.py`

Cover: create session (no questions 404), submit answer, duplicate answer 400, complete session score calculation.

### 7d — Run tests

```bash
cd backend
pytest tests/ -v
```

---

## Step 8: Add admin question management endpoints — `backend/app/routers/questions.py`

**Problem:** There are no write endpoints. Questions can only be seeded via `seed.py`. There's no way to add, edit, or delete questions without running scripts.

**Fix:** Add `POST /`, `PUT /{id}`, and `DELETE /{id}` behind an `is_admin` guard.

### 8a — Add `is_admin` flag to User model — `backend/app/models/user.py`

```python
is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
```

Add a new Alembic migration:
```bash
cd backend
alembic revision --autogenerate -m "add_is_admin_to_users"
alembic upgrade head
```

### 8b — Add admin dependency — `backend/app/dependencies.py`

```python
from fastapi import HTTPException, status

def get_admin_user(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin required")
    return current_user
```

### 8c — Add write routes to `backend/app/routers/questions.py`

```python
from app.schemas.question import QuestionCreate, QuestionOut

@router.post("/", response_model=QuestionOut, status_code=201)
def create_question(
    body: QuestionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    question = Question(**body.model_dump())
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.put("/{question_id}", response_model=QuestionOut)
def update_question(
    question_id: int,
    body: QuestionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    question = db.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    for k, v in body.model_dump().items():
        setattr(question, k, v)
    db.commit()
    db.refresh(question)
    return question


@router.delete("/{question_id}", status_code=204)
def delete_question(
    question_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    question = db.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(question)
    db.commit()
```

### 8d — Add `QuestionCreate` schema — `backend/app/schemas/question.py`

```python
from typing import Literal, Optional
from pydantic import BaseModel

class QuestionCreate(BaseModel):
    topic: str
    subtopic: Optional[str] = None
    difficulty: Literal["easy", "medium", "hard"]
    stem: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_ans: Literal["A", "B", "C", "D"]
    explanation: Optional[str] = None
    image_path: Optional[str] = None
    reference: Optional[str] = None
```

---

## Step 9: Build and test end-to-end

```bash
cd /mnt/c/repos/structural-pe-prep
docker-compose up --build
```

Verify:
- [ ] `http://localhost` loads the login page
- [ ] Register a new user, log in
- [ ] Start a Practice session, answer questions, see feedback immediately
- [ ] Start an Exam session, watch the timer count down in real time (Step 1 fix)
- [ ] Submit the exam, land on Results with no double-fetch (Step 6 fix)
- [ ] Question with `image_path` set renders the diagram thumbnail
- [ ] Backend health: `http://localhost:8000/api/health` returns `{"status": "ok"}`

---

## Order of completion

| # | File(s) | Change | Effort |
|---|---------|--------|--------|
| 1 | `frontend/src/components/exam/Timer.tsx` | `useRef` → `useState` | ~10 lines |
| 2 | `frontend/src/pages/Exam.tsx` | Retry failed answer submission | ~15 lines |
| 3 | `backend/static/images/` + `backend/main.py` | Create static dir, guard mount | ~5 lines + images |
| 4 | `backend/app/schemas/session.py` | `Literal` mode, `Field` bounds on `question_count` | ~5 lines |
| 5 | `backend/requirements.txt` + `backend/main.py` + `backend/app/routers/auth.py` | slowapi rate limiting | ~20 lines |
| 6 | `frontend/src/pages/Exam.tsx` + `Results.tsx` | Pass result through nav state | ~10 lines |
| 7 | `backend/tests/` | pytest conftest + auth/session tests | ~80 lines |
| 8 | `backend/app/models/user.py` + `routers/questions.py` + `schemas/question.py` + migration | Admin CRUD endpoints | ~60 lines |
| 9 | — | `docker-compose up --build` | test only |
