// extension/src/legal-assistant.ts
import * as vscode from 'vscode';
import { GDPRBackendClient } from './api/client';

export class LegalAssistant {
    private client: GDPRBackendClient;
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.client = new GDPRBackendClient();
    }

    async askQuestion() {
        const question = await vscode.window.showInputBox({
            placeHolder: 'Pregunta sobre GDPR o política de privacidad...',
            prompt: 'Ej: ¿Necesito consentimiento explícito para guardar emails?'
        });

        if (question) {
            try {
                const answer = await this.client.askLegalQuestion(question);
                this.showLegalAnswer(answer);
            } catch (error) {
                vscode.window.showErrorMessage(`Error: ${error}`);
            }
        }
    }

    private showLegalAnswer(answer: any) {
        const panel = vscode.window.createWebviewPanel(
            'legalAnswer',
            'Respuesta Legal GDPR',
            vscode.ViewColumn.Beside,
            { enableScripts: true }
        );

        panel.webview.html = this.getWebviewContent(answer);
    }

    private getWebviewContent(answer: any): string {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: var(--vscode-font-family); padding: 20px; }
                .risk-high { color: #f85149; border-left: 4px solid #f85149; padding-left: 10px; }
                .risk-medium { color: #d29922; border-left: 4px solid #d29922; padding-left: 10px; }
                .risk-low { color: #3fb950; border-left: 4px solid #3fb950; padding-left: 10px; }
            </style>
        </head>
        <body>
            <h2>🔍 Análisis Legal GDPR</h2>
            <div class="risk-${answer.risk_level.toLowerCase()}">
                <strong>Nivel de Riesgo:</strong> ${answer.risk_level}
            </div>
            <h3>Respuesta:</h3>
            <p>${answer.answer}</p>
            <h3>Recomendaciones:</h3>
            <ul>
                ${answer.recommendations.map((rec: string) => `<li>${rec}</li>`).join('')}
            </ul>
            <h3>Fuentes:</h3>
            <ul>
                ${answer.sources.map((source: any) => `<li>${source.article || source.title}</li>`).join('')}
            </ul>
        </body>
        </html>`;
    }
}