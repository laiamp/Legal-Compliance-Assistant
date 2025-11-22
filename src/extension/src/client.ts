export class GDPRBackendClient {
    private baseUrl: string;

    constructor(baseUrl: string = 'http://localhost:8000') {
        this.baseUrl = baseUrl;
    }

    async askLegalQuestion(question: string): Promise<LegalAnswer> {
        const response = await fetch(`${this.baseUrl}/api/legal/ask`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: question })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    async analyzeCode(code: string, language: string): Promise<CodeAnalysisResult> {
        const response = await fetch(`${this.baseUrl}/api/code/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, language })
        });

        return await response.json();
    }
}