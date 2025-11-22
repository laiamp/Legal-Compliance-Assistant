import * as vscode from 'vscode';
import { GDPRBackendClient } from './api/client';

export class CodeAnalyzer {
    private client: GDPRBackendClient;
    private diagnosticCollection: vscode.DiagnosticCollection;

    constructor() {
        this.client = new GDPRBackendClient();
        this.diagnosticCollection = vscode.languages.createDiagnosticCollection('gdpr');
    }

    async analyzeCurrentFile() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const document = editor.document;
        const code = document.getText();
        const language = document.languageId;

        try {
            const result = await this.client.analyzeCode(code, language);
            this.showAnalysisResults(result, document);
        } catch (error) {
            vscode.window.showErrorMessage(`Error en análisis: ${error}`);
        }
    }

    private showAnalysisResults(result: any, document: vscode.TextDocument) {
        const diagnostics: vscode.Diagnostic[] = [];

        result.issues.forEach((issue: any) => {
            const range = new vscode.Range(
                new vscode.Position(issue.line - 1, 0),
                new vscode.Position(issue.line - 1, 100)
            );

            const diagnostic = new vscode.Diagnostic(
                range,
                `${issue.message} - ${issue.suggestion}`,
                this.getDiagnosticSeverity(issue.severity)
            );

            diagnostic.source = 'GDPR Assistant';
            diagnostics.push(diagnostic);
        });

        this.diagnosticCollection.set(document.uri, diagnostics);

        // Mostrar resumen
        vscode.window.showInformationMessage(
            `GDPR Analysis: ${result.issues.length} issues found. Compliance score: ${result.compliance_score}%`
        );
    }

    private getDiagnosticSeverity(severity: string): vscode.DiagnosticSeverity {
        switch (severity) {
            case 'HIGH': return vscode.DiagnosticSeverity.Error;
            case 'MEDIUM': return vscode.DiagnosticSeverity.Warning;
            default: return vscode.DiagnosticSeverity.Information;
        }
    }
}