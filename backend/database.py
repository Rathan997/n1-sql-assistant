import sqlite3
import os
import sqlglot
from sqlglot import exp
from typing import List, Dict, Any, Tuple

class DatabaseHelper:
    def __init__(self, db_path: str):
        self.db_path = db_path

    def get_connection(self):
        return sqlite3.connect(self.db_path)

    def get_schema_summary(self) -> str:
        """Returns a string description of the database schema for the LLM prompt."""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # Get list of tables
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
        tables = [row[0] for row in cursor.fetchall()]
        
        schema_parts = []
        for table in tables:
            # Get column info
            cursor.execute(f"PRAGMA table_info({table});")
            columns = cursor.fetchall()
            col_desc = []
            for col in columns:
                # col[1] is name, col[2] is type, col[5] is pk
                pk_suffix = " (PK)" if col[5] else ""
                col_desc.append(f"{col[1]} {col[2]}{pk_suffix}")
            
            # Get foreign key info
            cursor.execute(f"PRAGMA foreign_key_list({table});")
            fks = cursor.fetchall()
            fk_desc = []
            for fk in fks:
                # fk[2] is table, fk[3] is from (local col), fk[4] is to (remote col)
                fk_desc.append(f"FOREIGN KEY ({fk[3]}) REFERENCES {fk[2]}({fk[4]})")
                
            table_summary = f"Table: {table}\nColumns: {', '.join(col_desc)}"
            if fk_desc:
                table_summary += f"\nRelations: {', '.join(fk_desc)}"
            schema_parts.append(table_summary)
            
        conn.close()
        return "\n\n".join(schema_parts)

    def execute_query(self, query: str) -> Tuple[List[Dict[str, Any]], List[str]]:
        """Executes a SQL query and returns (rows as dicts, column_names)."""
        self.validate_query_safety(query)
        
        conn = self.get_connection()
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        try:
            cursor.execute(query)
            rows = cursor.fetchall()
            column_names = [description[0] for description in cursor.description] if cursor.description else []
            result = [dict(row) for row in rows]
            return result, column_names
        finally:
            conn.close()

    def validate_query_safety(self, query: str) -> None:
        """Validates that the SQL query is a read-only SELECT statement using sqlglot."""
        try:
            parsed = sqlglot.parse(query)
            for statement in parsed:
                if not statement:
                    continue
                # Ensure the statement is a SELECT
                if not isinstance(statement, exp.Select):
                    raise ValueError("Only SELECT queries are allowed for safety reasons.")
                
                # Check for CTEs or subqueries containing modifications (though sqlglot select class is generally read-only, let's be safe)
                for node in statement.walk():
                    if isinstance(node, (exp.Insert, exp.Update, exp.Delete, exp.Drop, exp.Create, exp.Alter)):
                        raise ValueError("Data modification operations (INSERT, UPDATE, DELETE, DROP, CREATE, ALTER) are strictly prohibited.")
        except Exception as e:
            if isinstance(e, ValueError):
                raise e
            raise ValueError(f"Invalid SQL Query syntax: {str(e)}")
