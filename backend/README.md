Backend for Cheatix.ai v1

How to run (from this folder):

1) Create and activate a virtual environment:
   python -m venv .venv
   . .venv\Scripts\Activate.ps1

2) Install dependencies:
   pip install -r requirements.txt

3) Start the server:
   uvicorn app.main:app --reload

Then open:
   http://127.0.0.1:8000/health
