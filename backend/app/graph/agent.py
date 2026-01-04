"""
NEXUS LangGraph Agent
Implements the agentic workflow for GraphRAG with Groq LLM.
"""

import time
import json
import asyncio
from typing import Literal, AsyncGenerator
from langgraph.graph import StateGraph, END
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage

from .state import AgentState, TraceEvent, Document, GraphContext
from .prompts import (
    DECOMPOSE_PROMPT,
    GRADE_DOCUMENTS_PROMPT,
    REWRITE_QUERY_PROMPT,
    GENERATE_ANSWER_PROMPT,
)
from ..config import get_settings


settings = get_settings()

# Initialize LLMs
llm = ChatGroq(
    model=settings.groq_model,
    temperature=0.1,
    api_key=settings.groq_api_key or None,
)

llm_fast = ChatGroq(
    model=settings.groq_model_fast,
    temperature=0,
    api_key=settings.groq_api_key or None,
)


def parse_json_safe(text: str) -> dict:
    """Safely parse JSON from LLM response."""
    try:
        # Try to find JSON in the response
        start = text.find('{')
        end = text.rfind('}') + 1
        if start >= 0 and end > start:
            return json.loads(text[start:end])
    except:
        pass
    return {}


async def input_node(state: AgentState) -> AgentState:
    """Entry point: Initialize state and log input."""
    return {
        **state,
        "current_node": "Input",
        "rewrite_count": 0,
        "trace_events": state.get("trace_events", []) + [
            {
                "event": "node_enter",
                "node": "Input",
                "content": None,
                "data": {"query": state["query"]},
                "duration_ms": None,
                "timestamp": time.time(),
            }
        ],
    }


async def decompose_node(state: AgentState) -> AgentState:
    """Break complex queries into sub-queries."""
    start_time = time.time()
    
    prompt = DECOMPOSE_PROMPT.format(query=state["query"])
    
    try:
        response = await llm_fast.ainvoke([HumanMessage(content=prompt)])
        result = parse_json_safe(response.content)
        sub_queries = result.get("sub_queries", [state["query"]])
    except Exception as e:
        sub_queries = [state["query"]]
    
    duration = int((time.time() - start_time) * 1000)
    
    return {
        **state,
        "current_node": "Decompose",
        "sub_queries": sub_queries,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Decompose",
                "content": None,
                "data": {"sub_queries": sub_queries},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


async def graph_retrieve_node(state: AgentState) -> AgentState:
    """Query Neo4j knowledge graph (mock implementation)."""
    start_time = time.time()
    
    # Mock graph retrieval - replace with real Neo4j queries
    mock_nodes = [
        {"id": "1", "label": state["query"][:20], "type": "concept"},
        {"id": "2", "label": "Related Doc 1", "type": "document"},
        {"id": "3", "label": "Entity A", "type": "entity"},
        {"id": "4", "label": "Related Doc 2", "type": "document"},
        {"id": "5", "label": "Core Concept", "type": "concept"},
    ]
    
    mock_edges = [
        {"source": "1", "target": "2", "relationship": "relates_to"},
        {"source": "1", "target": "3", "relationship": "describes"},
        {"source": "3", "target": "4", "relationship": "references"},
        {"source": "2", "target": "5", "relationship": "contains"},
    ]
    
    graph_context: GraphContext = {
        "nodes": mock_nodes,
        "edges": mock_edges,
        "query_used": state["query"],
    }
    
    duration = int((time.time() - start_time) * 1000) + 150  # Add mock latency
    
    return {
        **state,
        "current_node": "Graph_Retrieve",
        "graph_context": graph_context,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Graph_Retrieve",
                "content": None,
                "data": {"nodes_found": len(mock_nodes), "edges_found": len(mock_edges)},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


async def vector_retrieve_node(state: AgentState) -> AgentState:
    """Retrieve documents via keyword search from uploaded documents."""
    start_time = time.time()
    
    # Import document search
    from ..retrieval.documents import search_chunks, get_all_documents
    
    # Search through uploaded documents
    chunks = search_chunks(state["query"], top_k=5)
    
    if chunks:
        # Use real documents
        docs: list[Document] = [
            {
                "id": chunk.id,
                "content": chunk.content,
                "source": chunk.source,
                "score": 0.9 - (i * 0.05),  # Simulate decreasing relevance
                "metadata": chunk.metadata,
            }
            for i, chunk in enumerate(chunks)
        ]
    else:
        # Fallback to helpful message if no documents uploaded
        all_docs = get_all_documents()
        if not all_docs:
            docs = [
                {
                    "id": "info",
                    "content": "No documents have been uploaded to the knowledge base yet. Please upload documents using the API endpoint POST /api/documents/upload to add your knowledge.",
                    "source": "system_info",
                    "score": 1.0,
                    "metadata": {},
                }
            ]
        else:
            docs = [
                {
                    "id": "no_match",
                    "content": f"No relevant documents found for this query. The knowledge base contains {len(all_docs)} documents. Try rephrasing your question.",
                    "source": "system_info", 
                    "score": 0.5,
                    "metadata": {},
                }
            ]
    
    duration = int((time.time() - start_time) * 1000)
    
    return {
        **state,
        "current_node": "Vector_Retrieve",
        "vector_docs": docs,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Vector_Retrieve",
                "content": None,
                "data": {"docs_found": len(docs), "top_score": docs[0]["score"] if docs else 0},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


async def grade_node(state: AgentState) -> AgentState:
    """Evaluate relevance of retrieved documents."""
    start_time = time.time()
    
    # Build context summary
    doc_summaries = [f"- {doc['source']}: {doc['content'][:100]}" for doc in state.get("vector_docs", [])]
    context = "\n".join(doc_summaries) if doc_summaries else "No documents retrieved."
    
    prompt = GRADE_DOCUMENTS_PROMPT.format(
        query=state["query"],
        context=context
    )
    
    try:
        response = await llm_fast.ainvoke([HumanMessage(content=prompt)])
        result = parse_json_safe(response.content)
        score = result.get("score", 0.8)
        reasoning = result.get("reasoning", "Documents appear relevant")
        is_relevant = result.get("sufficient", score >= 0.6)
    except Exception as e:
        score = 0.75
        reasoning = "Default grade applied"
        is_relevant = True
    
    duration = int((time.time() - start_time) * 1000)
    
    return {
        **state,
        "current_node": "Grade",
        "relevance_score": score,
        "grade_reasoning": reasoning,
        "is_relevant": is_relevant,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Grade",
                "content": None,
                "data": {"score": score, "passed": is_relevant},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


async def rewrite_query_node(state: AgentState) -> AgentState:
    """Rewrite query when relevance is low."""
    start_time = time.time()
    
    prompt = REWRITE_QUERY_PROMPT.format(
        query=state["query"],
        reasoning=state.get("grade_reasoning", "Low relevance")
    )
    
    try:
        response = await llm_fast.ainvoke([HumanMessage(content=prompt)])
        new_query = response.content.strip()
    except Exception as e:
        new_query = state["query"] + " (expanded)"
    
    duration = int((time.time() - start_time) * 1000)
    
    return {
        **state,
        "current_node": "Rewrite_Query",
        "query": new_query,
        "rewrite_count": state["rewrite_count"] + 1,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Rewrite_Query",
                "content": None,
                "data": {"new_query": new_query, "attempt": state["rewrite_count"] + 1},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


async def generate_node(state: AgentState) -> AgentState:
    """Generate final answer with citations."""
    start_time = time.time()
    
    # Format contexts
    graph_ctx = ""
    if state.get("graph_context"):
        nodes = state["graph_context"].get("nodes", [])
        graph_ctx = f"Found {len(nodes)} related concepts in the knowledge graph."
    
    doc_ctx = ""
    docs = state.get("vector_docs", [])
    for i, doc in enumerate(docs, 1):
        doc_ctx += f"[{i}] {doc['source']}: {doc['content']}\n"
    
    prompt = GENERATE_ANSWER_PROMPT.format(
        query=state["query"],
        graph_context=graph_ctx or "No graph context available.",
        doc_context=doc_ctx or "No documents retrieved."
    )
    
    try:
        response = await llm.ainvoke([HumanMessage(content=prompt)])
        answer = response.content
    except Exception as e:
        answer = f"I apologize, but I encountered an error generating the response: {str(e)}"
    
    # Extract citations
    citations = [
        {"id": i + 1, "source": doc["source"], "snippet": doc["content"][:100], "relevance": doc["score"]}
        for i, doc in enumerate(docs)
    ]
    
    duration = int((time.time() - start_time) * 1000)
    
    return {
        **state,
        "current_node": "Generate",
        "final_answer": answer,
        "citations": citations,
        "trace_events": state["trace_events"] + [
            {
                "event": "node_exit",
                "node": "Generate",
                "content": None,
                "data": {"answer_length": len(answer)},
                "duration_ms": duration,
                "timestamp": time.time(),
            }
        ],
    }


def should_rewrite(state: AgentState) -> Literal["rewrite", "generate"]:
    """Decide whether to rewrite query or proceed to generation."""
    if not state.get("is_relevant", True) and state.get("rewrite_count", 0) < 3:
        return "rewrite"
    return "generate"


def build_nexus_graph() -> StateGraph:
    """Construct the NEXUS agent graph."""
    
    graph = StateGraph(AgentState)
    
    # Add nodes
    graph.add_node("input", input_node)
    graph.add_node("decompose", decompose_node)
    graph.add_node("graph_retrieve", graph_retrieve_node)
    graph.add_node("vector_retrieve", vector_retrieve_node)
    graph.add_node("grade", grade_node)
    graph.add_node("rewrite_query", rewrite_query_node)
    graph.add_node("generate", generate_node)
    
    # Define edges
    graph.set_entry_point("input")
    graph.add_edge("input", "decompose")
    graph.add_edge("decompose", "graph_retrieve")
    graph.add_edge("graph_retrieve", "vector_retrieve")
    graph.add_edge("vector_retrieve", "grade")
    
    # Conditional: rewrite loop or generate
    graph.add_conditional_edges(
        "grade",
        should_rewrite,
        {
            "rewrite": "rewrite_query",
            "generate": "generate",
        }
    )
    
    # Rewrite loops back to retrieval
    graph.add_edge("rewrite_query", "graph_retrieve")
    
    # Generate terminates
    graph.add_edge("generate", END)
    
    return graph.compile()


# Export compiled graph
nexus_agent = build_nexus_graph()


async def run_agent_stream(query: str, session_id: str = "default") -> AsyncGenerator[dict, None]:
    """Run the agent and yield events for streaming."""
    
    initial_state: AgentState = {
        "query": query,
        "session_id": session_id,
        "sub_queries": [],
        "graph_context": None,
        "vector_docs": [],
        "relevance_score": 0.0,
        "grade_reasoning": "",
        "is_relevant": True,
        "rewrite_count": 0,
        "current_node": "",
        "final_answer": None,
        "citations": [],
        "trace_events": [],
    }
    
    # Node order for tracking
    nodes = ["Input", "Decompose", "Graph_Retrieve", "Vector_Retrieve", "Grade", "Generate"]
    
    try:
        # Run the graph
        result = await nexus_agent.ainvoke(initial_state)
        
        # Yield trace events
        for event in result.get("trace_events", []):
            yield event
            await asyncio.sleep(0.05)  # Small delay for UI feedback
        
        # Yield graph data
        if result.get("graph_context"):
            yield {
                "event": "graph_update",
                "node": None,
                "content": None,
                "data": result["graph_context"],
                "duration_ms": None,
                "timestamp": time.time(),
            }
        
        # Stream tokens from final answer
        answer = result.get("final_answer", "")
        for char in answer:
            yield {
                "event": "token",
                "node": None,
                "content": char,
                "data": None,
                "duration_ms": None,
                "timestamp": time.time(),
            }
            await asyncio.sleep(0.01)  # Simulate streaming delay
        
        # Done event
        yield {
            "event": "done",
            "node": None,
            "content": None,
            "data": {"citations": result.get("citations", [])},
            "duration_ms": None,
            "timestamp": time.time(),
        }
        
    except Exception as e:
        yield {
            "event": "error",
            "node": None,
            "content": str(e),
            "data": None,
            "duration_ms": None,
            "timestamp": time.time(),
        }
