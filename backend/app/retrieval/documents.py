"""
Document ingestion and storage for NEXUS knowledge base.
"""

import os
import uuid
import hashlib
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel


class DocumentChunk(BaseModel):
    """A chunk of a document."""
    id: str
    content: str
    source: str
    chunk_index: int
    metadata: dict


class IngestedDocument(BaseModel):
    """Metadata for an ingested document."""
    id: str
    filename: str
    content_hash: str
    chunks_count: int
    ingested_at: str
    size_bytes: int


# In-memory storage (replace with Neo4j in production)
document_store: dict[str, IngestedDocument] = {}
chunk_store: List[DocumentChunk] = []


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks."""
    chunks = []
    start = 0
    text = text.strip()
    
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        
        # Try to break at sentence boundary
        if end < len(text):
            last_period = chunk.rfind('.')
            last_newline = chunk.rfind('\n')
            break_point = max(last_period, last_newline)
            if break_point > chunk_size // 2:
                chunk = chunk[:break_point + 1]
                end = start + break_point + 1
        
        chunks.append(chunk.strip())
        start = end - overlap
    
    return [c for c in chunks if c]  # Filter empty chunks


async def ingest_document(filename: str, content: str) -> IngestedDocument:
    """
    Ingest a document into the knowledge base.
    
    1. Compute content hash
    2. Split into chunks
    3. Store chunks with metadata
    4. Return document metadata
    """
    # Generate document ID
    doc_id = str(uuid.uuid4())[:8]
    content_hash = hashlib.md5(content.encode()).hexdigest()[:12]
    
    # Check for duplicate
    for existing in document_store.values():
        if existing.content_hash == content_hash:
            return existing
    
    # Chunk the document
    chunks = chunk_text(content)
    
    # Store chunks
    for i, chunk_content in enumerate(chunks):
        chunk = DocumentChunk(
            id=f"{doc_id}_chunk_{i}",
            content=chunk_content,
            source=filename,
            chunk_index=i,
            metadata={"doc_id": doc_id, "filename": filename}
        )
        chunk_store.append(chunk)
    
    # Store document metadata
    doc = IngestedDocument(
        id=doc_id,
        filename=filename,
        content_hash=content_hash,
        chunks_count=len(chunks),
        ingested_at=datetime.now().isoformat(),
        size_bytes=len(content.encode())
    )
    document_store[doc_id] = doc
    
    return doc


def search_chunks(query: str, top_k: int = 5) -> List[DocumentChunk]:
    """
    Simple keyword search through chunks.
    (Replace with vector similarity in production)
    """
    query_lower = query.lower()
    scored_chunks = []
    
    for chunk in chunk_store:
        # Simple relevance scoring based on keyword presence
        content_lower = chunk.content.lower()
        score = 0
        
        for word in query_lower.split():
            if word in content_lower:
                score += content_lower.count(word)
        
        if score > 0:
            scored_chunks.append((score, chunk))
    
    # Sort by score descending
    scored_chunks.sort(key=lambda x: x[0], reverse=True)
    
    return [chunk for _, chunk in scored_chunks[:top_k]]


def get_all_documents() -> List[IngestedDocument]:
    """Get all ingested documents."""
    return list(document_store.values())


def get_document_chunks(doc_id: str) -> List[DocumentChunk]:
    """Get all chunks for a specific document."""
    return [c for c in chunk_store if c.metadata.get("doc_id") == doc_id]


def clear_knowledge_base():
    """Clear all documents and chunks."""
    document_store.clear()
    chunk_store.clear()
