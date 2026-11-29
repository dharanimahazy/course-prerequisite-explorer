# Knowledge Graph Based Course Prerequisite Explorer

An interactive Knowledge Graph web application that visualizes college course prerequisites as a clean, explorable roadmap from Semester 1 to Semester 6.

## Features
- **Interactive Prerequisite Tracing:** Click any course to highlight its complete prerequisite chain and unlocked future courses.
- **Progress Simulator:** Mark courses as completed to dynamically unlock next-semester subjects (Completed / Ready to Take / Locked).
- **Automated Cycle Detection:** Uses NetworkX to validate the curriculum as a Directed Acyclic Graph (DAG) with zero deadlocks.
- **Offline Pyvis Export:** One-click export of a standalone, interactive Left-to-Right hierarchical HTML graph.

## Tech Stack
- **Backend:** Python, Flask, NetworkX, Pyvis, Neo4j
- **Frontend:** React, Vite, Tailwind CSS, React Flow, Framer Motion

## How to Run Locally

### 1. Backend
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Terminal Commands
git add README.md
git commit -m "Add README.md"
git push