import os
import json
import google.generativeai as genai
from dotenv import load_dotenv

# Load env from home directory or project directory
load_dotenv(os.path.expanduser("~/.env"))
load_dotenv()

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

class LLMService:
    def __init__(self):
        self.model_name = "gemini-1.5-flash"

    def generate_sql(self, schema_desc: str, user_question: str) -> dict:
        """
        Translates a user question into a SQLite SQL query based on the schema description.
        Returns a dict with: 'sql', 'explanation', 'chart_type', 'x_column', 'y_column'.
        """
        if not os.getenv("GEMINI_API_KEY"):
            raise ValueError("GEMINI_API_KEY not found in environment or .env file.")

        prompt = f"""
You are an expert SQL generation assistant. Your task is to translate a natural language question into a single valid, read-only SQLite SELECT statement.

Here is the database schema:
{schema_desc}

Guidelines:
1. Generate ONLY valid SQLite syntax.
2. The query MUST be a read-only SELECT statement. Never modify database records or structure.
3. Be precise with table joins and column names matching the schema.
4. Suggest a suitable chart type to visualize the query results.
   - If the results are a single value or list of unrelated items, use "none".
   - If the results show a trend over time (e.g. dates/months on X-axis), use "line".
   - If the results compare numeric quantities across categories (e.g. employee names vs salary, department vs budget), use "bar".
   - If the results show proportions/percentages (e.g. shares of a total), use "pie".
5. Identify which returned columns should map to the X-axis (independent/category) and Y-axis (dependent/numeric/count).

You MUST respond ONLY with a raw JSON object matching the following structure, with no markdown code block wraps, no explanation outside the JSON:
{{
  "sql": "SELECT ...",
  "explanation": "A short, user-friendly explanation of how the query works.",
  "chart_type": "bar" | "line" | "pie" | "none",
  "x_column": "name_of_column_for_x_axis_or_null",
  "y_column": "name_of_column_for_y_axis_or_null"
}}

User Question: "{user_question}"
JSON Response:
"""
        model = genai.GenerativeModel(self.model_name)
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean up any potential markdown wrapping
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()
        
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Fallback if LLM output was malformed JSON
            raise ValueError(f"LLM returned invalid JSON: {text}")
