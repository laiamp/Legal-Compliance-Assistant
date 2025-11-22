from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader, TextLoader
import chromadb
from sentence_transformers import SentenceTransformer

class DocumentProcessor:
    def __init__(self):
        self.embedder = SentenceTransformer('all-MiniLM-L6-v2')
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200
        )
    
    async def process_gdpr_document(self, file_path: str):
        """Procesa el documento GDPR completo"""
        loader = PyPDFLoader(file_path)
        documents = loader.load()
        
        chunks = self.text_splitter.split_documents(documents)
        
        # Extraer artículos y estructura legal
        gdpr_structure = self._extract_gdpr_structure(chunks)
        return gdpr_structure
    
    def _extract_gdpr_structure(self, chunks):
        # Procesamiento específico para estructura legal GDPR
        articles = []
        current_article = None
        
        for chunk in chunks:
            if "Article" in chunk.page_content:
                # Extraer número de artículo y contenido
                article_data = self._parse_article(chunk.page_content)
                if article_data:
                    articles.append(article_data)
        
        return articles