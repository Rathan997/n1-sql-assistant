import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "company.db")

def create_mock_db():
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create tables
    cursor.execute("""
    CREATE TABLE departments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        budget REAL NOT NULL,
        location TEXT NOT NULL
    )
    """)
    
    cursor.execute("""
    CREATE TABLE employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        department_id INTEGER,
        hire_date TEXT NOT NULL,
        FOREIGN KEY (department_id) REFERENCES departments(id)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE salaries (
        employee_id INTEGER,
        salary REAL NOT NULL,
        bonus REAL DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        department_id INTEGER,
        status TEXT NOT NULL,
        FOREIGN KEY (department_id) REFERENCES departments(id)
    )
    """)
    
    # Insert mock data
    departments = [
        ("Engineering", 1500000.0, "San Francisco"),
        ("Marketing", 500000.0, "New York"),
        ("Sales", 800000.0, "Chicago"),
        ("HR", 200000.0, "San Francisco"),
        ("Design", 350000.0, "New York")
    ]
    cursor.executemany("INSERT INTO departments (name, budget, location) VALUES (?, ?, ?)", departments)
    
    employees = [
        ("Alice Johnson", "Engineering Manager", 1, "2020-01-15"),
        ("Bob Smith", "Senior Software Engineer", 1, "2021-03-10"),
        ("Charlie Brown", "Software Engineer", 1, "2022-07-01"),
        ("Diana Prince", "Product Designer", 5, "2021-09-15"),
        ("Evan Wright", "Marketing Lead", 2, "2019-11-01"),
        ("Fiona Gallagher", "Sales Representative", 3, "2022-02-15"),
        ("George Costanza", "Sales Assistant", 3, "2023-01-10"),
        ("Harriet Tubman", "HR Director", 4, "2018-05-20"),
        ("Ian Malcolm", "Data Scientist", 1, "2021-06-01")
    ]
    cursor.executemany("INSERT INTO employees (name, role, department_id, hire_date) VALUES (?, ?, ?, ?)", employees)
    
    salaries = [
        (1, 140000.0, 15000.0),
        (2, 120000.0, 10000.0),
        (3, 95000.0, 5000.0),
        (4, 90000.0, 4000.0),
        (5, 85000.0, 6000.0),
        (6, 75000.0, 12000.0),
        (7, 50000.0, 2000.0),
        (8, 105000.0, 5000.0),
        (9, 115000.0, 8000.0)
    ]
    cursor.executemany("INSERT INTO salaries (employee_id, salary, bonus) VALUES (?, ?, ?)", salaries)
    
    projects = [
        ("Alpha App", 1, "In Progress"),
        ("Beta Redesign", 5, "Planning"),
        ("Q3 Marketing Campaign", 2, "Completed"),
        ("Enterprise Sales Outreach", 3, "In Progress"),
        ("Internal Training Portal", 4, "Completed")
    ]
    cursor.executemany("INSERT INTO projects (name, department_id, status) VALUES (?, ?, ?)", projects)
    
    conn.commit()
    conn.close()
    print(f"Mock database created at: {DB_PATH}")

if __name__ == "__main__":
    create_mock_db()
