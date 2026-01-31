# BotFree AI Dashboard & RAG Agent - Walkthrough

This guide provides step-by-step instructions to set up, run, and use the **BotFree AI Dashboard**, including the new **AI Agent** with RAG (Retrieval Augmented Generation) capabilities.

## 🌟 Project Overview

This is a full-stack application connecting Brands with Influencers.
- **Frontend**: React + Tailwind CSS (Vite)
- **Backend**: Node.js + Express + MongoDB
- **AI Engine**: Python (FastAPI) + Ollama (Llama 3)
- **Features**:
    - User Authentication (Company & Influencer)
    - Influencer Onboarding (YouTube/Instagram Integration)
    - **AI Agent**: Chat interface that analyzes real database stats using Llama 3.

---

## 🛠️ Prerequisites

Ensure you have the following installed:
1.  **Node.js** (v18+)
2.  **Python** (v3.10+)
3.  **MongoDB Atlas** (URI ready)
4.  **Ollama** ([Download Here](https://ollama.com/))
    - After installing, run `ollama pull llama3` in your terminal.

---

## 🚀 Setup & Installation

### 1. Database Setup
Ensure you have a `.env` file in `backend/` with your MongoDB URI:
```env
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/botfree
JWT_SECRET=your_super_secret_key
PORT=5000
```

### 2. Backend (Node.js)
The Node backend handles API requests, authentication, and coordinates the AI.

```bash
cd backend
npm install
# Starts the server on port 5000
node server.js
```

### 3. Frontend (React)
The user interface for Companies and Influencers.

```bash
cd website
npm install
# Starts the frontend on localhost:5173
npm run dev
```

### 4. AI Brain (Python)
The Python server runs the Llama 3 model and processes RAG requests.

```bash
cd backend/python
pip install fastapi uvicorn ollama
# Starts the AI server on port 8080
python ai_server.py
```

---

## 💡 How to Use the RAG AI Agent

The **Retrieval Augmented Generation (RAG)** feature allows the AI to "read" your database stats and give you advice.

1.  **Register an Influencer**:
    - Log out and Sign Up as an **Influencer**.
    - Complete onboarding (connect a mock YouTube channel or enter a handle).
    - ensure their handle is saved (e.g., `@techsarah` or `@mkbhd`).

2.  **Log in as a Company**:
    - Sign Up/Login as a **Company**.
    - Go to `Dashboard` -> `AI Agent` (Sidebar).

3.  **Chat with the AI**:
    - Type a query mentioning the influencer's handle:
      > "Analyze the performance of **@techsarah** for a tech review campaign."
    
4.  **What Happens**:
    - The Node Backend finds "techsarah" in the MongoDB.
    - It extracts her stats (Subscribers: 1.2M, Views: 50M).
    - It sends this data + your question to the **Python AI Server**.
    - **Llama 3** generates a strategic response based on those *exact* numbers.

---

## 🔧 Troubleshooting

- **"AI Server Error" / Fallback Message**:
    - Ensure `python ai_server.py` is running.
    - Ensure **Ollama** is running in your taskbar.
    - Check if the model is downloaded: `ollama list`.

- **CORS Errors**:
    - The Python server is configured to accept `*` (all origins).
    - Ensure it is running on port **8080** (default in script).

- **Data Not Found**:
    - The AI matches users by **Name** or **YouTube Handle**.
    - Ensure the spelling matches exactly (case-insensitive).

---

## 📂 Key File Structure

- `backend/server.js`: Main Node server entry point.
- `backend/routes/ai.js`: Logic to fetch DB data and call Python.
- `backend/python/ai_server.py`: FastAPI server running Llama 3.
- `website/src/views/AIAgent.tsx`: The Chat UI component.
