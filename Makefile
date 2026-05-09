.PHONY: backend frontend seed migrate

backend:
	cd backend && .venv/Scripts/activate && uvicorn main:app --reload --port 8000

frontend:
	cd frontend && npm run dev

seed:
	cd backend && .venv/Scripts/activate && python -m app.seed

migrate:
	cd backend && .venv/Scripts/activate && alembic upgrade head

setup-backend:
	cd backend && python -m venv .venv && .venv/Scripts/activate && pip install -r requirements.txt

setup-frontend:
	cd frontend && npm install
