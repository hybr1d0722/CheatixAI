Cheatix.ai v1 – Minimal PGN → analysis web app

Backend:
- FastAPI (Python)
- python-chess for PGN parsing

Frontend:
- React + Vite

HOW TO RUN (DEV)

1) Backend

   cd backend
   python -m venv .venv
   . .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload

   Then open in browser:
   http://127.0.0.1:8000/health

2) Frontend

   Open a new terminal:

   cd frontend
   npm install
   npm run dev

   Then open in browser:
   http://127.0.0.1:5173/

3) Use the app

   - Paste a complete PGN into the left textarea.
   - Click "Analyze game".
   - See player names, result, opening, and a move table on the right.
