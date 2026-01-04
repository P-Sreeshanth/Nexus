"""
NEXUS API Routes
Provides REST endpoints and SSE streaming for the agent.
"""

import json
import time
from typing import AsyncGenerator
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from .schemas import ChatRequest, HealthResponse
from ..graph.agent import run_agent_stream
from ..config import get_settings

router = APIRouter()
settings = get_settings()


async def event_generator(query: str, session_id: str) -> AsyncGenerator[str, None]:
    """Generate SSE events from agent execution."""
    try:
        async for event in run_agent_stream(query, session_id):
            # Format as SSE
            data = json.dumps(event)
            yield f"data: {data}\n\n"
    except Exception as e:
        error_event = {"event": "error", "content": str(e), "timestamp": time.time()}
        yield f"data: {json.dumps(error_event)}\n\n"


@router.post("/chat/stream")
async def stream_chat(request: ChatRequest):
    """
    Stream agent execution with real-time trace events.
    
    Returns SSE stream with events:
    - node_enter: Agent entering a node
    - node_exit: Agent completed a node
    - token: Streaming response token
    - graph_update: Knowledge graph data
    - done: Execution complete
    - error: Error occurred
    """
    return StreamingResponse(
        event_generator(request.query, request.session_id or "default"),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )


@router.post("/chat")
async def chat(request: ChatRequest):
    """
    Non-streaming chat endpoint.
    Runs the full agent and returns the final response.
    """
    events = []
    final_answer = ""
    citations = []
    graph_data = None
    
    async for event in run_agent_stream(request.query, request.session_id or "default"):
        events.append(event)
        
        if event["event"] == "token" and event.get("content"):
            final_answer += event["content"]
        elif event["event"] == "graph_update":
            graph_data = event.get("data")
        elif event["event"] == "done":
            citations = event.get("data", {}).get("citations", [])
    
    return {
        "answer": final_answer,
        "citations": citations,
        "graph_data": graph_data,
    }


@router.get("/graph/explore/{node_id}")
async def explore_node(node_id: str):
    """
    Get neighbors of a specific node in the knowledge graph.
    """
    # Mock implementation - replace with real Neo4j query
    return {
        "node_id": node_id,
        "neighbors": [
            {"id": "n1", "label": "Related Node 1", "relationship": "connects_to"},
            {"id": "n2", "label": "Related Node 2", "relationship": "references"},
        ]
    }


# ============================================================
# DOCUMENT UPLOAD ENDPOINTS
# ============================================================

from fastapi import UploadFile, File, Form
from ..retrieval.documents import (
    ingest_document,
    get_all_documents,
    search_chunks,
    clear_knowledge_base,
    IngestedDocument
)


@router.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    """
    Upload a document to the knowledge base.
    Supports .txt, .md, .py, .json, .csv files.
    """
    # Read file content
    content = await file.read()
    
    try:
        text_content = content.decode("utf-8")
    except UnicodeDecodeError:
        return {"error": "Could not decode file. Please upload a text-based file."}
    
    # Ingest document
    doc = await ingest_document(file.filename or "untitled.txt", text_content)
    
    return {
        "success": True,
        "document": doc.model_dump(),
        "message": f"Successfully ingested '{doc.filename}' with {doc.chunks_count} chunks"
    }


@router.post("/documents/upload-text")
async def upload_text(content: str = Form(...), filename: str = Form("pasted_text.txt")):
    """
    Upload raw text content directly.
    """
    if not content.strip():
        return {"error": "Content cannot be empty"}
    
    doc = await ingest_document(filename, content)
    
    return {
        "success": True,
        "document": doc.model_dump(),
        "message": f"Successfully ingested '{doc.filename}' with {doc.chunks_count} chunks"
    }


@router.get("/documents")
async def list_documents():
    """
    List all ingested documents.
    """
    docs = get_all_documents()
    return {
        "count": len(docs),
        "documents": [doc.model_dump() for doc in docs]
    }


@router.get("/documents/search")
async def search_documents(q: str, top_k: int = 5):
    """
    Search through document chunks.
    """
    chunks = search_chunks(q, top_k)
    return {
        "query": q,
        "results": [chunk.model_dump() for chunk in chunks]
    }


@router.delete("/documents")
async def delete_all_documents():
    """
    Clear all documents from the knowledge base.
    """
    clear_knowledge_base()
    return {"success": True, "message": "Knowledge base cleared"}


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    System health check with component status.
    """
    docs = get_all_documents()
    groq_status = "configured" if settings.groq_api_key else "not_configured"
    neo4j_status = "configured" if settings.neo4j_password else "not_configured"
    
    return HealthResponse(
        status="healthy",
        components={
            "groq": groq_status,
            "neo4j": neo4j_status,
            "documents": len(docs),
        },
        version="1.0.0"
    )
