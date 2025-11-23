"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CheckComplianceCommand = void 0;
const vscode = __importStar(require("vscode"));
async function fetchComplianceErrors(fileContent) {
    const response = await fetch('http://localhost:8000/analyze_code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code: fileContent
            // Nota: Quitamos 'include_code_fix' del body porque tu main.py actual
            // no lo tiene en el modelo Pydantic, aunque el prompt sí lo pide.
            // Esto evita errores 422 si FastAPI es estricto.
        }),
    });
    if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
    }
    const data = (await response.json());
    return data.map(v => ({
        startLine: v.error_location.start_line - 1,
        endLine: v.error_location.end_line - 1,
        code: v.diagnostics.rule_id,
        message: `${v.diagnostics.compliance_iso}\n${v.diagnostics.compliance_policy}`,
        fix: v.suggested_fix,
        fixCode: v.code_fix
    }));
}
class CheckComplianceCommand {
    constructor(outputChannel, diffProvider) {
        this.outputChannel = outputChannel;
        this.id = 'legalComplianceAssistant.checkCompliance';
        this.diagCollection = vscode.languages.createDiagnosticCollection('legalCompliance');
        this.activeViolations = [];
        this.changeListener = null;
        this.diffProvider = diffProvider;
    }
    async execute() {
        if (!vscode.workspace.workspaceFolders?.length) {
            vscode.window.showWarningMessage('Open a folder or workspace to run Check Compliance.');
            return;
        }
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('Open a file to run Check Compliance.');
            return;
        }
        const doc = editor.document;
        this.clearAll();
        this.outputChannel.appendLine('─'.repeat(60));
        this.outputChannel.appendLine(`📄 Processing: ${doc.uri.fsPath}`);
        this.outputChannel.show(true);
        this.outputChannel.appendLine('🔄 Fetching compliance analysis...');
        let violations;
        try {
            violations = await fetchComplianceErrors(doc.getText());
        }
        catch (err) {
            this.outputChannel.appendLine(`❌ API error: ${err}`);
            vscode.window.showErrorMessage('Failed to fetch compliance analysis.');
            return;
        }
        if (violations.length === 0) {
            this.outputChannel.appendLine('✅ No compliance issues found.');
            vscode.window.showInformationMessage('No compliance issues found.');
            return;
        }
        const diagnostics = [];
        this.outputChannel.appendLine(`\n🔍 Found ${violations.length} potential violation(s):\n`);
        for (const v of violations) {
            this.outputChannel.appendLine(`   ❌ [${v.code}] Lines ${v.startLine + 1}–${v.endLine + 1}`);
            this.outputChannel.appendLine(`      Fix: ${v.fix}`);
            const range = new vscode.Range(v.startLine, 0, v.endLine, doc.lineAt(v.endLine).text.length);
            const diagnostic = new vscode.Diagnostic(range, `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`, vscode.DiagnosticSeverity.Error);
            diagnostic.source = 'Legal Compliance';
            diagnostics.push(diagnostic);
            const headerDecoration = vscode.window.createTextEditorDecorationType({
                after: { contentText: `  ⚠️ ${v.code}`, color: '#ff6b6b', fontWeight: 'bold', margin: '0 0 0 1rem' },
            });
            const rangeDecoration = vscode.window.createTextEditorDecorationType({
                backgroundColor: 'rgba(255, 100, 100, 0.15)',
                borderWidth: '0 0 0 3px',
                borderStyle: 'solid',
                borderColor: 'rgba(255, 80, 80, 0.8)',
                overviewRulerColor: 'rgba(255, 80, 80, 0.8)',
                isWholeLine: true,
            });
            editor.setDecorations(headerDecoration, [{ range: new vscode.Range(v.startLine, 0, v.startLine, 0) }]);
            editor.setDecorations(rangeDecoration, [{ range }]);
            this.activeViolations.push({ violation: v, headerDecoration, rangeDecoration });
        }
        this.diagCollection.set(doc.uri, diagnostics);
        this.changeListener = vscode.workspace.onDidChangeTextDocument(e => {
            if (e.document.uri.toString() !== doc.uri.toString())
                return;
            for (const change of e.contentChanges) {
                const toRemove = this.activeViolations.filter(av => change.range.start.line <= av.violation.endLine && change.range.end.line >= av.violation.startLine);
                toRemove.forEach(av => this.removeViolation(av, e.document));
            }
        });
        this.outputChannel.appendLine(`✅ Compliance check complete. ${violations.length} issue(s) found.`);
        vscode.window.showWarningMessage(`${violations.length} compliance issue(s) found.`);
    }
    // --- LÓGICA DEL DIFF VIEW ---
    async showFixes() {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const candidates = this.activeViolations.filter(av => !!av.violation.fixCode);
        if (candidates.length === 0) {
            vscode.window.showInformationMessage('No hay code fixes disponibles.');
            return;
        }
        const pick = await vscode.window.showQuickPick(candidates.map(av => ({
            label: `$(diff) Revisar Fix [${av.violation.code}]`,
            description: `Líneas ${av.violation.startLine + 1}–${av.violation.endLine + 1}`,
            detail: av.violation.fix,
            av
        })), { placeHolder: 'Selecciona un error para ver el Diff de la solución', matchOnDetail: true });
        if (!pick)
            return;
        // En lugar de aplicar directamente, abrimos el DIFF
        await this.openDiffView(editor, pick.av);
    }
    async openDiffView(editor, av) {
        const v = av.violation;
        if (!v.fixCode)
            return;
        const doc = editor.document;
        const originalText = doc.getText();
        // 1. Calcular Offsets para cortar y pegar con precisión
        const startOffset = doc.offsetAt(new vscode.Position(v.startLine, 0));
        // Calculamos el final: endLine + 1 para incluir toda la línea y su salto de línea
        let endOffset;
        if (v.endLine + 1 >= doc.lineCount) {
            endOffset = doc.getText().length; // Si es la última línea
        }
        else {
            endOffset = doc.offsetAt(new vscode.Position(v.endLine + 1, 0));
        }
        const contentBefore = originalText.substring(0, startOffset);
        const contentAfter = originalText.substring(endOffset);
        // Aseguramos que el fix tenga un salto de línea al final si no estamos al final del archivo
        let cleanFix = v.fixCode;
        if (!cleanFix.endsWith('\n') && contentAfter.length > 0) {
            cleanFix += '\n';
        }
        // 2. Construir el archivo virtual completo (Como quedaría si aplicas el fix)
        const fullVirtualContent = contentBefore + cleanFix + contentAfter;
        // 3. Crear URI Virtual
        const originalUri = doc.uri;
        const virtualUri = originalUri.with({
            scheme: 'compliance-fix',
            path: `FIX_${v.code}_${originalUri.path}`,
            query: JSON.stringify({
                originalUri: originalUri.toString(),
                violationCode: v.code
            })
        });
        // 4. Registrar contenido en el Provider
        this.diffProvider.registerDiffContent(virtualUri, fullVirtualContent);
        // 5. Abrir VS Code Diff View
        await vscode.commands.executeCommand('vscode.diff', originalUri, // IZQUIERDA: Archivo actual
        virtualUri, // DERECHA: Propuesta de la IA
        `Revisión: ${v.code} (Original ↔ IA)` // Título de la pestaña
        );
        vscode.window.showInformationMessage('Revisa los cambios. Usa el comando "Apply Compliance Fix" para confirmar.');
    }
    // Este método será llamado por el comando "Apply" cuando el usuario acepte el diff
    async applyDiff(activeEditor) {
        // Verificamos que estamos en la vista de diff de nuestra extensión
        if (activeEditor.document.uri.scheme !== 'compliance-fix')
            return;
        try {
            const query = JSON.parse(activeEditor.document.uri.query);
            const originalUri = vscode.Uri.parse(query.originalUri);
            const newContent = activeEditor.document.getText(); // El contenido de la derecha (verde)
            const edit = new vscode.WorkspaceEdit();
            // Reemplazo total del archivo original con el contenido fusionado
            edit.replace(originalUri, new vscode.Range(0, 0, 999999, 0), newContent);
            const success = await vscode.workspace.applyEdit(edit);
            if (success) {
                await vscode.commands.executeCommand('workbench.action.closeActiveEditor'); // Cerrar diff
                vscode.window.showInformationMessage(`✅ Fix aplicado para ${query.violationCode}`);
                // Opcional: Re-ejecutar el chequeo para limpiar los errores visuales
                // this.execute(); 
            }
        }
        catch (e) {
            vscode.window.showErrorMessage("Error aplicando el fix: " + e);
        }
    }
    removeViolation(av, doc) {
        av.headerDecoration.dispose();
        av.rangeDecoration.dispose();
        this.activeViolations = this.activeViolations.filter(v => v !== av);
        // Reconstruir diagnósticos restantes
        const remaining = this.activeViolations.map(av2 => {
            const v = av2.violation;
            const endLine = Math.min(v.endLine, doc.lineCount - 1);
            const d = new vscode.Diagnostic(new vscode.Range(v.startLine, 0, endLine, doc.lineAt(endLine).text.length), `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`, vscode.DiagnosticSeverity.Error);
            d.source = 'Legal Compliance';
            return d;
        });
        this.diagCollection.set(doc.uri, remaining);
    }
    clearAll() {
        this.diagCollection.clear();
        this.activeViolations.forEach(av => {
            av.headerDecoration.dispose();
            av.rangeDecoration.dispose();
        });
        this.activeViolations = [];
        this.changeListener?.dispose();
        this.changeListener = null;
    }
    dispose() {
        this.clearAll();
        this.diagCollection.dispose();
    }
}
exports.CheckComplianceCommand = CheckComplianceCommand;
//# sourceMappingURL=checkCompliance.js.map