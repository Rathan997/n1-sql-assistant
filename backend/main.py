import os
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import DatabaseHelper
from llm_service import LLMService
from generate_mock_db import create_mock_db, DB_PATH

app = FastAPI(title="AI-Powered NL-to-SQL Assistant API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
db_helper = DatabaseHelper(DB_PATH)
llm_service = LLMService()

class QueryRequest(BaseModel):
    prompt: str

@app.on_event("startup")
def startup_event():
    # Automatically generate the mock DB on startup if it doesn't exist
    if not os.path.exists(DB_PATH):
        print("Generating mock database...")
        create_mock_db()

@app.get("/api/schema")
def get_schema():
    """Returns the visual schema structure for the UI."""
    try:
        schema_text = db_helper.get_schema_summary()
        return {"schema": schema_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/query")
def process_query(request: QueryRequest):
    """Processes a natural language query, generates SQL, executes it, and returns results."""
    # Check if Gemini API key is configured
    if not os.getenv("GEMINI_API_KEY"):
        raise HTTPException(
            status_code=400, 
            detail="GEMINI_API_KEY is missing. Please set it in the environment or your user's .env file."
        )

    try:
        # 1. Get schema context
        schema_desc = db_helper.get_schema_summary()
        
        # 2. Ask LLM to translate question to SQL
        llm_response = llm_service.generate_sql(schema_desc, request.prompt)
        sql_query = llm_response.get("sql", "")
        
        # 3. Validate safety
        db_helper.validate_query_safety(sql_query)
        
        # 4. Execute query
        results, columns = db_helper.execute_query(sql_query)
        
        return {
            "sql": sql_query,
            "explanation": llm_response.get("explanation", ""),
            "chart_type": llm_response.get("chart_type", "none"),
            "x_column": llm_response.get("x_column"),
            "y_column": llm_response.get("y_column"),
            "columns": columns,
            "data": results
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
