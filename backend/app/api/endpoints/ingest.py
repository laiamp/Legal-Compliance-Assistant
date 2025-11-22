from fastapi import APIRouter
from llama_index.core import SimpleDirectoryReader, VectorStoreIndex, StorageContext, load_index_from_storage
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from pydantic import BaseModel
import base64
import os
import tempfile
from pathlib import Path

router = APIRouter()

class DocumentRequest(BaseModel):
    body: str  # base64-encoded binary content
    filename: str  # optional filename for tracking

# Storage directory for the persistent index
STORAGE_DIR = Path("../storage")
DATA_DIR = Path("../data")

# Ensure directories exist
STORAGE_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)

@router.post("")
def ingest(request: DocumentRequest):
    """
    Accepts a base64-encoded document, decodes it, indexes it into the vector store,
    and persists the index.
    """
    try:
        # Decode base64 document
        document_bytes = base64.b64decode(request.body)
        
        # Save to temporary file or data directory
        file_path = DATA_DIR / request.filename
        with open(file_path, 'wb') as f:
            f.write(document_bytes)
        
        # Initialize embedding model
        embed_model = HuggingFaceEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
        
        # Load the new document
        documents = SimpleDirectoryReader(input_files=[str(file_path)]).load_data()
        
        # Try to load existing index or create new one
        if (STORAGE_DIR / "docstore.json").exists():
            # Load existing index
            storage_context = StorageContext.from_defaults(persist_dir=str(STORAGE_DIR))
            index = load_index_from_storage(storage_context, embed_model=embed_model)
            # Insert new documents into existing index
            for doc in documents:
                index.insert(doc)
        else:
            # Create new index
            index = VectorStoreIndex.from_documents(documents, embed_model=embed_model)
        
        # Persist the updated index
        index.storage_context.persist(persist_dir=str(STORAGE_DIR))
        
        # Log currently stored documents
        print("\n" + "="*60)
        print("📚 CURRENTLY STORED DOCUMENTS IN INDEX")
        print("="*60)
        
        # List all files in the data directory
        stored_files = list(DATA_DIR.glob("*"))
        if stored_files:
            for idx, file in enumerate(stored_files, 1):
                file_size = file.stat().st_size
                size_kb = file_size / 1024
                print(f"{idx}. {file.name} ({size_kb:.2f} KB)")
            print(f"\nTotal documents: {len(stored_files)}")
        else:
            print("No documents currently stored.")
        
        print("="*60 + "\n")
        
        return {
            "status": "success",
            "message": f"Document '{request.filename}' indexed successfully",
            "document_count": len(documents),
            "total_stored": len(stored_files)
        }
        
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to index document: {str(e)}"
        }