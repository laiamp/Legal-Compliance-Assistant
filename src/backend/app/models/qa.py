from langchain.chains import RetrievalQA
from langchain_community.vectorstores import Chroma
from langchain_community.llms import Ollama  # o OpenAI, etc.
from langchain.prompts import PromptTemplate

class LegalQAExpert:
    def __init__(self, vector_store_path: str):
        self.vector_store = Chroma(
            persist_directory=vector_store_path,
            embedding_function=self._get_embedding_function()
        )
        self.llm = Ollama(model="llama2")  # o tu modelo preferido
        
        self.qa_prompt = PromptTemplate(
            template="""Eres un experto en GDPR y la política de privacidad de la empresa.

Contexto legal relevante:
{context}

Pregunta: {question}

Basándote en el contexto anterior y tu conocimiento experto:
1. Proporciona una respuesta precisa citando artículos específicos
2. Indica el nivel de riesgo (BAJO, MEDIO, ALTO)
3. Sugiere acciones de cumplimiento
4. Menciona si hay conflictos con la política de la empresa

Respuesta:""",
            input_variables=["context", "question"]
        )
    
    async def answer_legal_question(self, question: str) -> dict:
        # Recuperación de contextos relevantes
        relevant_docs = self.vector_store.similarity_search(question, k=5)
        context = "\n\n".join([doc.page_content for doc in relevant_docs])
        
        # Generación de respuesta
        response = self.llm.predict(
            self.qa_prompt.format(context=context, question=question)
        )
        
        return {
            "answer": response,
            "sources": [doc.metadata for doc in relevant_docs],
            "risk_level": self._extract_risk_level(response),
            "recommendations": self._extract_recommendations(response)
        }