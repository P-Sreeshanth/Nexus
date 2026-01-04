# 🌌 NEXUS: Agentic GraphRAG Platform

A next-generation knowledge intelligence platform powered by LangGraph and Groq, featuring an immersive Three.js interface with real-time agent transparency.

![NEXUS Banner](https://via.placeholder.com/1200x400/050505/6366f1?text=NEXUS+%7C+Agentic+GraphRAG)

## ✨ Features

- **🧠 Agentic RAG**: LangGraph-powered agent with intelligent query routing
- **📊 Knowledge Graph**: Neo4j integration for relationship-aware retrieval
- **⚡ Lightning Fast**: Groq's llama-3.3-70b-specdec for <500ms inference
- **👁️ Full Transparency**: Real-time Agent Trace shows reasoning steps
- **🎨 Immersive UI**: Three.js particle cloud reacts to agent state
- **🔄 Self-Correcting**: Automatic query rewriting when relevance is low

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- (Optional) Neo4j Database
- Groq API Key

### Frontend Setup

```bash
cd nexus/frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

### Backend Setup

```bash
cd nexus/backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: .\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.example .env
# Edit .env with your API keys

# Start the server
uvicorn app.main:app --reload --port 8000
```

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    NEXUS Frontend (Next.js)                  │
│  ┌─────────────┬─────────────────────────┬───────────────┐  │
│  │ Agent Trace │    3D Knowledge Graph    │  Chat + AI    │  │
│  └─────────────┴─────────────────────────┴───────────────┘  │
│                     Three.js Particle Background             │
└───────────────────────────┬─────────────────────────────────┘
                            │ SSE Stream
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    NEXUS Backend (FastAPI)                   │
│  ┌─────────────────────────────────────────────────────────┐│
│  │              LangGraph Agent (State Machine)             ││
│  │  Input → Decompose → Graph_Retrieve → Vector_Retrieve   ││
│  │                          ↓                               ││
│  │                       Grade ←─── Rewrite_Query           ││
│  │                          ↓                               ││
│  │                      Generate                            ││
│  └─────────────────────────────────────────────────────────┘│
│        ↓                                      ↓              │
│   ┌─────────┐                          ┌───────────┐        │
│   │  Neo4j  │                          │   Groq    │        │
│   │ (Graph) │                          │   (LLM)   │        │
│   └─────────┘                          └───────────┘        │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Design System

- **Theme**: Obsidian Dark (#050505) with Electric Indigo (#6366f1) accents
- **Typography**: Inter/Geist with wide tracking for luxury tech feel
- **Effects**: Glassmorphism panels with backdrop blur
- **Animation**: Framer Motion for micro-interactions

## ⚙️ Environment Variables

### Backend (.env)

```bash
GROQ_API_KEY=gsk_your_key_here
NEO4J_URI=neo4j://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_password
FRONTEND_URL=http://localhost:3000
```

## 📁 Project Structure

```
nexus/
├── frontend/                  # Next.js 15 App
│   ├── src/
│   │   ├── app/              # App Router pages
│   │   ├── components/       # React components
│   │   │   ├── three/       # Three.js components
│   │   │   ├── chat/        # Chat interface
│   │   │   └── graph/       # Graph visualization
│   │   ├── stores/          # Zustand state management
│   │   └── lib/             # Utilities
│   └── package.json
│
├── backend/                   # FastAPI Backend
│   ├── app/
│   │   ├── main.py          # FastAPI entry
│   │   ├── config.py        # Settings
│   │   ├── graph/           # LangGraph agent
│   │   ├── api/             # REST endpoints
│   │   └── retrieval/       # Neo4j & vector store
│   └── requirements.txt
│
└── README.md
```

## 🔧 Tech Stack

### Frontend
- Next.js 15 (App Router)
- React Three Fiber + Drei
- Framer Motion
- Tailwind CSS
- Zustand

### Backend
- FastAPI
- LangGraph
- LangChain + Groq
- Neo4j (optional)
- Pydantic

## 📄 License

MIT License - Feel free to use for your own projects!

---

Built with 💜 by NEXUS Team
