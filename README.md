# AI-Powered Natural Language-to-SQL Assistant

A full-stack project that translates natural language questions (e.g., *"What is the budget of departments in San Francisco?"*) into SQL queries, executes them safely against a SQLite database, and dynamically renders the results as tables and interactive charts.

This project is a strong addition to a portfolio, showcasing skills in **AI/LLM integration**, **safe SQL execution/parsing**, and **interactive data visualization**.

---

## Technical Architecture

- **Backend**: Python 3.10+, FastAPI, Uvicorn, SQLite, [SQLGlot](https://github.com/tobymao/sqlglot) (SQL parser & safety validator), Google GenAI/Gemini API.
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, [Recharts](https://recharts.org/) (for charts), Lucide icons.

---

## Getting Started

### 1. Set Up Your API Key

Before running the backend, you need a Gemini API Key. If you do not have one, get it from [Google AI Studio](https://aistudio.google.com/).

Run the following command in PowerShell to save it securely:
```powershell
$val = Read-Host "Enter GEMINI_API_KEY" -AsSecureString; if ($val) { $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($val); $PlainVal = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR); if (!(Test-Path "$HOME\.env")) { New-Item -Path "$HOME\.env" -ItemType File }; Add-Content -Path "$HOME\.env" -Value "GEMINI_API_KEY=$PlainVal"; Write-Host "Saved to $HOME\.env" }
```

Alternatively, create a `.env` file inside the `backend/` directory:
```env
GEMINI_API_KEY=your_actual_api_key_here
```

### 2. Set Up the Backend

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Initialize virtual environment and install dependencies:
   ```bash
   py -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Run the FastAPI development server:
   ```bash
   python main.py
   ```
   *Note: This will automatically generate a mock SQLite database (`company.db`) containing sales, employee, department, and project records upon startup.*

### 3. Set Up the Frontend

1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the React Vite app:
   ```bash
   npm run dev
   ```
4. Open your browser and go to `http://localhost:5173`.

---

## Code Structure

- `backend/`
  - `main.py`: FastAPI routes, startup mock-DB auto-generation, CORS rules.
  - `database.py`: SQLite connection helper & SQL safety validation (ensures query is a read-only `SELECT` statement using `sqlglot`).
  - `llm_service.py`: Generates the SQL query and chart suggestion using Gemini API based on the database schema.
  - `generate_mock_db.py`: Seeds the relational DB with mock data.
- `frontend/`
  - `src/App.tsx`: Rich dynamic operations chat and visual charting UI using Recharts.
  - `src/index.css` & `tailwind.config.js`: Tailwind styling configuration.

---

## Safe SQL Execution Sandbox

To prevent database tampering (SQL Injection/Mutations), the backend parses the generated SQL using `sqlglot` to verify:
1. Every statement is a `SELECT` query.
2. No modification nodes (e.g., `Insert`, `Update`, `Delete`, `Drop`, `Create`, `Alter`) are present in the syntax tree.
3. If validation fails, query execution is immediately aborted, protecting your data.
