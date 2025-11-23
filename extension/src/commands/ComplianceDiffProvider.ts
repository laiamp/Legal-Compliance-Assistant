import * as vscode from 'vscode';

export class ComplianceDiffProvider implements vscode.TextDocumentContentProvider {
  // Evento para notificar a VS Code cuando el contenido virtual cambia
  onDidChangeEmitter = new vscode.EventEmitter<vscode.Uri>();
  onDidChange = this.onDidChangeEmitter.event;

  // Almacén temporal: URI (string) -> Contenido del archivo completo (string)
  private contentMap = new Map<string, string>();

  // Método obligatorio: VS Code llama a esto cuando intenta leer un archivo con esquema 'compliance-fix'
  provideTextDocumentContent(uri: vscode.Uri): string {
    return this.contentMap.get(uri.toString()) || "";
  }

  // Método helper para guardar la propuesta de la IA
  registerDiffContent(uri: vscode.Uri, content: string) {
    this.contentMap.set(uri.toString(), content);
    this.onDidChangeEmitter.fire(uri); // Avisar a VS Code que refresque
  }
}