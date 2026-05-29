"""
AI Service: Semantic search using sentence-transformers + ChromaDB.
No external LLM API needed — embeddings run locally.
"""

import chromadb
from chromadb.config import Settings as ChromaSettings
from sentence_transformers import SentenceTransformer
from typing import List
import os

from app.core.config import settings


class EmbeddingService:
    COLLECTION_NAME = "documents"
    MODEL_NAME = "all-MiniLM-L6-v2"

    def __init__(self):
        os.makedirs(settings.CHROMA_DB_PATH, exist_ok=True)
        self._client = chromadb.PersistentClient(
            path=settings.CHROMA_DB_PATH,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._collection = self._client.get_or_create_collection(
            name=self.COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )
        self._model = SentenceTransformer(self.MODEL_NAME)

    def _embed(self, texts: List[str]) -> List[List[float]]:
        return self._model.encode(texts, convert_to_numpy=True).tolist()

    def add_document(self, doc_id: int, title: str, content: str) -> None:
        """
        Delete existing chunks for this doc first, then re-add.
        This prevents duplicates if the same doc is uploaded twice.
        """
        # Always clean up old entries for this doc_id first
        self.delete_document(doc_id)

        chunks = self._chunk_text(content, chunk_size=500, overlap=50)
        if not chunks:
            chunks = [content[:1000]]

        ids = [f"doc_{doc_id}_chunk_{i}" for i in range(len(chunks))]
        embeddings = self._embed(chunks)
        metadatas = [
            {"doc_id": doc_id, "title": title, "chunk_index": i}
            for i in range(len(chunks))
        ]

        self._collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadatas,
        )

    def search(self, query: str, top_k: int = 5) -> List[dict]:
        """
        Semantic search — returns ONE best result per document (no duplicates).
        """
        total = self._collection.count()
        if total == 0:
            return []

        query_embedding = self._embed([query])[0]

        # Fetch more results than needed so we can deduplicate by doc_id
        fetch_k = min(top_k * 4, total)

        results = self._collection.query(
            query_embeddings=[query_embedding],
            n_results=fetch_k,
            include=["documents", "metadatas", "distances"],
        )

        if not results["ids"][0]:
            return []

        output = []
        seen_doc_ids = set()  # Track which doc_ids we've already added

        for i in range(len(results["ids"][0])):
            meta = results["metadatas"][0][i]
            doc_id = meta["doc_id"]

            # FIX: Skip if we already have a result for this document
            if doc_id in seen_doc_ids:
                continue
            seen_doc_ids.add(doc_id)

            distance = results["distances"][0][i]
            score = round(max(0.0, 1 - (distance / 2)), 4)

            output.append({
                "doc_id": doc_id,
                "title": meta["title"],
                "snippet": results["documents"][0][i][:300],
                "score": score,
            })

            # Stop once we have enough unique documents
            if len(output) >= top_k:
                break

        return output

    def delete_document(self, doc_id: int) -> None:
        """Remove all chunks for a document from the vector store."""
        try:
            existing = self._collection.get(where={"doc_id": doc_id})
            if existing["ids"]:
                self._collection.delete(ids=existing["ids"])
        except Exception:
            pass  # Collection may be empty, that's fine

    @staticmethod
    def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        words = text.split()
        if not words:
            return []
        chunks = []
        i = 0
        while i < len(words):
            chunk = " ".join(words[i: i + chunk_size])
            chunks.append(chunk)
            i += chunk_size - overlap
            if i >= len(words):
                break
        return chunks


_embedding_service: EmbeddingService | None = None


def get_embedding_service() -> EmbeddingService:
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = EmbeddingService()
    return _embedding_service