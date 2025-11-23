import * as vscode from 'vscode';

/**
 * Provider de contenido virtual para diff views de compliance fixes
 */
export class ComplianceDiffProvider implements vscode.TextDocumentContentProvider {
    private diffContents = new Map<string, string>();
    private _onDidChange = new vscode.EventEmitter<vscode.Uri>();
    
    readonly onDidChange = this._onDidChange.event;

    /**
     * Registra el contenido completo del archivo con el fix aplicado
     */
    registerDiffContent(uri: vscode.Uri, content: string): void {
        this.diffContents.set(uri.toString(), content);
        this._onDidChange.fire(uri);
    }

    /**
     * Limpia el contenido de un URI específico
     */
    clearDiffContent(uri: vscode.Uri): void {
        this.diffContents.delete(uri.toString());
    }

    /**
     * Limpia todos los contenidos registrados
     */
    clearAll(): void {
        this.diffContents.clear();
    }

    /**
     * Provee el contenido para el documento virtual (requerido por VS Code)
     */
    provideTextDocumentContent(uri: vscode.Uri): string {
        const content = this.diffContents.get(uri.toString());
        if (!content) {
            return '// Error: No se pudo cargar el contenido del fix';
        }
        return content;
    }

    dispose(): void {
        this.diffContents.clear();
        this._onDidChange.dispose();
    }
}