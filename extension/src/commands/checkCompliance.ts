import * as vscode from 'vscode';
import { ComplianceDiffProvider } from './ComplianceDiffProvider';

interface ApiViolation {
  error_location: { start_line: number; end_line: number };
  code_snippet: string;
  diagnostics: { rule_id: string; compliance_iso: string; compliance_policy: string };
  suggested_fix: string;
  code_fix?: string;        
}

interface ComplianceViolation {
  startLine: number;
  endLine: number;
  code: string;
  message: string;
  fix: string;                
  fixCode?: string;   
}

interface ActiveViolation {
  violation: ComplianceViolation;
  headerDecoration: vscode.TextEditorDecorationType;
  rangeDecoration: vscode.TextEditorDecorationType;
}

async function fetchComplianceErrors(fileContent: string): Promise<ComplianceViolation[]> {
  const response = await fetch('http://localhost:8000/analyze_code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: fileContent }),
  });

  if (!response.ok) {
    throw new Error(`API returned ${response.status}`);
  }

  const data = (await response.json()) as ApiViolation[];

  return data.map(v => ({
    startLine: v.error_location.start_line - 1,
    endLine: v.error_location.end_line - 1,
    code: v.diagnostics.rule_id,
    message: `${v.diagnostics.compliance_iso}\n${v.diagnostics.compliance_policy}`,
    fix: v.suggested_fix,
    fixCode: v.code_fix
  }));
}

export class CheckComplianceCommand {
  id = 'legalComplianceAssistant.checkCompliance';
  private diagCollection = vscode.languages.createDiagnosticCollection('legalCompliance');
  private activeViolations: ActiveViolation[] = [];
  private changeListener: vscode.Disposable | null = null;
  private diffProvider: ComplianceDiffProvider;
  private currentDiffUri: vscode.Uri | null = null; // NUEVO: Track current diff

  constructor(
    private outputChannel: vscode.OutputChannel,
    diffProvider: ComplianceDiffProvider 
  ) {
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

    let violations: ComplianceViolation[];
    try {
      violations = await fetchComplianceErrors(doc.getText());
    } catch (err) {
      this.outputChannel.appendLine(`❌ API error: ${err}`);
      vscode.window.showErrorMessage('Failed to fetch compliance analysis.');
      return;
    }

    if (violations.length === 0) {
      this.outputChannel.appendLine('✅ No compliance issues found.');
      vscode.window.showInformationMessage('No compliance issues found.');
      return;
    }

    const diagnostics: vscode.Diagnostic[] = [];
    this.outputChannel.appendLine(`\n🔍 Found ${violations.length} potential violation(s):\n`);

    for (const v of violations) {
      this.outputChannel.appendLine(`   ❌ [${v.code}] Lines ${v.startLine + 1}–${v.endLine + 1}`);
      this.outputChannel.appendLine(`      Fix: ${v.fix}`);
      
      const range = new vscode.Range(v.startLine, 0, v.endLine, doc.lineAt(v.endLine).text.length);
      const diagnostic = new vscode.Diagnostic(
        range,
        `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`,
        vscode.DiagnosticSeverity.Error
      );
      diagnostic.source = 'Legal Compliance';
      diagnostic.code = v.code; // AÑADIDO: Para code actions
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
      if (e.document.uri.toString() !== doc.uri.toString()) return;
      for (const change of e.contentChanges) {
        const toRemove = this.activeViolations.filter(
          av => change.range.start.line <= av.violation.endLine && change.range.end.line >= av.violation.startLine
        );
        toRemove.forEach(av => this.removeViolation(av, e.document));
      }
    });

    this.outputChannel.appendLine(`✅ Compliance check complete. ${violations.length} issue(s) found.`);
    
    // MEJORADO: Mostrar botón de acción si hay fixes
    const fixableCount = violations.filter(v => v.fixCode).length;
    if (fixableCount > 0) {
      const action = await vscode.window.showWarningMessage(
        `${violations.length} compliance issue(s) found. ${fixableCount} have automated fixes.`,
        'Review Fixes',
        'Dismiss'
      );
      
      if (action === 'Review Fixes') {
        await this.showFixes();
      }
    } else {
      vscode.window.showWarningMessage(`${violations.length} compliance issue(s) found.`);
    }
  }

  // --- LÓGICA DEL DIFF VIEW ---

  async showFixes() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const candidates = this.activeViolations.filter(av => !!av.violation.fixCode);
    if (candidates.length === 0) {
      vscode.window.showInformationMessage('No hay code fixes disponibles.');
      return;
    }

    const pick = await vscode.window.showQuickPick(
      candidates.map(av => ({
        label: `$(bug) ${av.violation.code}`, // MEJORADO: Mejor icono
        description: `Líneas ${av.violation.startLine + 1}–${av.violation.endLine + 1}`,
        detail: av.violation.fix,
        av
      })),
      { placeHolder: 'Selecciona un error para ver el Diff de la solución', matchOnDetail: true }
    );

    if (!pick) return;
    
    await this.openDiffView(editor, pick.av);
  }

  private async openDiffView(editor: vscode.TextEditor, av: ActiveViolation) {
    const v = av.violation;
    if (!v.fixCode) return;

    const doc = editor.document;
    const originalText = doc.getText();

    // 1. Calcular Offsets para cortar y pegar con precisión
    const startOffset = doc.offsetAt(new vscode.Position(v.startLine, 0));
    
    let endOffset: number;
    if (v.endLine + 1 >= doc.lineCount) {
      endOffset = originalText.length;
    } else {
      endOffset = doc.offsetAt(new vscode.Position(v.endLine + 1, 0));
    }

    const contentBefore = originalText.substring(0, startOffset);
    const contentAfter = originalText.substring(endOffset);

    // Aseguramos que el fix tenga un salto de línea al final si no estamos al final del archivo
    let cleanFix = v.fixCode.trim(); // MEJORADO: trim primero
    if (contentAfter.length > 0 && !cleanFix.endsWith('\n')) {
      cleanFix += '\n';
    }

    // 2. Construir el archivo virtual completo
    const fullVirtualContent = contentBefore + cleanFix + contentAfter;

    // 3. Crear URI Virtual (MEJORADO: URI más único con timestamp)
    const originalUri = doc.uri;
    const virtualUri = originalUri.with({
      scheme: 'compliance-fix',
      path: originalUri.path, // SIMPLIFICADO: Usar path original
      fragment: `fix-${v.code}-${Date.now()}` // MEJORADO: Fragment único
    });

    // 4. Registrar contenido en el Provider
    this.diffProvider.registerDiffContent(virtualUri, fullVirtualContent);
    this.currentDiffUri = virtualUri; // NUEVO: Guardar referencia

    // 5. Abrir VS Code Diff View
    await vscode.commands.executeCommand(
      'vscode.diff',
      originalUri,
      virtualUri,
      `Compliance Fix: ${v.code} (Current ↔ Proposed)` // MEJORADO: Título en inglés
    );
    
    // MEJORADO: Notificación con botones de acción
    const action = await vscode.window.showInformationMessage(
      `Review the proposed fix for ${v.code}`,
      { modal: false }, // No-modal para no bloquear
      'Apply Fix',
      'Cancel'
    );

    if (action === 'Apply Fix') {
      await this.applyFixFromDiff(originalUri, fullVirtualContent, v.code);
    } else if (action === 'Cancel') {
      // Limpiar y cerrar
      this.diffProvider.clearDiffContent(virtualUri);
      this.currentDiffUri = null;
      await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
    }
  }

  // NUEVO: Método auxiliar para aplicar fix
  private async applyFixFromDiff(originalUri: vscode.Uri, newContent: string, violationCode: string) {
    try {
      const doc = await vscode.workspace.openTextDocument(originalUri);
      const fullRange = new vscode.Range(
        0, 
        0, 
        doc.lineCount - 1, 
        doc.lineAt(doc.lineCount - 1).text.length
      );

      const edit = new vscode.WorkspaceEdit();
      edit.replace(originalUri, fullRange, newContent);

      const success = await vscode.workspace.applyEdit(edit);
      
      if (success) {
        await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
        
        // Limpiar diff provider
        if (this.currentDiffUri) {
          this.diffProvider.clearDiffContent(this.currentDiffUri);
          this.currentDiffUri = null;
        }
        
        vscode.window.showInformationMessage(`✅ Fix aplicado para ${violationCode}`);
        
        // Opcional: Re-ejecutar análisis
        // await this.execute();
      } else {
        vscode.window.showErrorMessage('Failed to apply fix.');
      }
    } catch (e) {
      vscode.window.showErrorMessage(`Error aplicando el fix: ${e}`);
    }
  }

  // Método público para comando "Apply" desde diff view
  public async applyDiff(activeEditor: vscode.TextEditor) {
    if (activeEditor.document.uri.scheme !== 'compliance-fix') {
      vscode.window.showWarningMessage('This command only works in compliance diff views.');
      return;
    }

    try {
      const virtualUri = activeEditor.document.uri;
      
      // MEJORADO: Extraer originalUri del path en lugar del query
      const originalUri = virtualUri.with({ 
        scheme: 'file',
        fragment: '' // Remover fragment
      });
      
      const newContent = activeEditor.document.getText();
      
      // Extraer código de violación del fragment
      const match = virtualUri.fragment.match(/fix-(.+?)-\d+/);
      const violationCode = match ? match[1] : 'unknown';

      await this.applyFixFromDiff(originalUri, newContent, violationCode);
    } catch (e) {
      vscode.window.showErrorMessage(`Error aplicando el fix: ${e}`);
    }
  }

  private removeViolation(av: ActiveViolation, doc: vscode.TextDocument) {
    av.headerDecoration.dispose();
    av.rangeDecoration.dispose();
    this.activeViolations = this.activeViolations.filter(v => v !== av);
    
    const remaining = this.activeViolations.map(av2 => {
      const v = av2.violation;
      const endLine = Math.min(v.endLine, doc.lineCount - 1);
      const d = new vscode.Diagnostic(
        new vscode.Range(v.startLine, 0, endLine, doc.lineAt(endLine).text.length),
        `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`,
        vscode.DiagnosticSeverity.Error
      );
      d.source = 'Legal Compliance';
      d.code = v.code; // AÑADIDO
      return d;
    });
    this.diagCollection.set(doc.uri, remaining);
  }

  private clearAll() {
    this.diagCollection.clear();
    this.activeViolations.forEach(av => {
      av.headerDecoration.dispose();
      av.rangeDecoration.dispose();
    });
    this.activeViolations = [];
    this.changeListener?.dispose();
    this.changeListener = null;
    
    // NUEVO: Limpiar diff actual
    if (this.currentDiffUri) {
      this.diffProvider.clearDiffContent(this.currentDiffUri);
      this.currentDiffUri = null;
    }
  }

  dispose() {
    this.clearAll();
    this.diagCollection.dispose();
  }
}