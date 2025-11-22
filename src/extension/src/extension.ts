import * as vscode from 'vscode';
import { LegalAssistant } from './legal-assistant';
import { CodeAnalyzer } from './code-analyzer';
import { CompliancePanel } from './compliance-panel';

export function activate(context: vscode.ExtensionContext) {
    const legalAssistant = new LegalAssistant(context);
    const codeAnalyzer = new CodeAnalyzer();
    const compliancePanel = new CompliancePanel(context.extensionUri);

    // Comandos de la extensión
    context.subscriptions.push(
        vscode.commands.registerCommand('gdpr-assistant.askLegalQuestion', 
            () => legalAssistant.askQuestion())
    );
    
    context.subscriptions.push(
        vscode.commands.registerCommand('gdpr-assistant.analyzeFile', 
            () => codeAnalyzer.analyzeCurrentFile())
    );

    // Panel de compliance
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            'gdpr-compliance-view',
            compliancePanel
        )
    );
}