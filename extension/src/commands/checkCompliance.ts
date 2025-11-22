import * as vscode from 'vscode';

interface ApiViolation {
  error_location: { start_line: number[]; end_line: number[] };
  code_snippet: string;
  diagnostics: { rule_id: string; compliance_iso: string; compliance_policy: string };
  suggested_fix: string;
}

interface ComplianceViolation {
  startLine: number;
  endLine: number;
  code: string;
  message: string;
  fix: string;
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

  return data.map((v) => ({
    startLine: v.error_location.start_line[0] - 1, // Convert to 0-indexed
    endLine: v.error_location.end_line[0] - 1,
    code: v.diagnostics.rule_id,
    message: `${v.diagnostics.compliance_iso}\n${v.diagnostics.compliance_policy}`,
    fix: v.suggested_fix,
  }));
}

export class CheckComplianceCommand {
  id = 'legalComplianceAssistant.checkCompliance';
  private diagCollection = vscode.languages.createDiagnosticCollection('legalCompliance');
  private activeViolations: ActiveViolation[] = [];
  private changeListener: vscode.Disposable | null = null;

  constructor(private outputChannel: vscode.OutputChannel) {}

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
      this.outputChannel.appendLine(`      ${v.message.replace(/\n/g, '\n      ')}`);
      this.outputChannel.appendLine(`      Fix: ${v.fix}\n`);

      const range = new vscode.Range(v.startLine, 0, v.endLine, doc.lineAt(v.endLine).text.length);
      const diag = new vscode.Diagnostic(range, `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`, vscode.DiagnosticSeverity.Error);
      diag.source = 'Legal Compliance';
      diagnostics.push(diag);

      const headerDecoration = vscode.window.createTextEditorDecorationType({
        after: { contentText: `  ⚠️ ${v.code}`, color: '#ff6b6b', fontWeight: 'bold', margin: '0 0 0 1rem' },
      });

      const rangeDecoration = vscode.window.createTextEditorDecorationType({
        backgroundColor: 'rgba(255, 100, 100, 0.15)',
        borderWidth: '0 0 0 3px',
        borderStyle: 'solid',
        borderColor: 'rgba(255, 80, 80, 0.8)',
        overviewRulerColor: 'rgba(255, 80, 80, 0.8)',
        overviewRulerLane: vscode.OverviewRulerLane.Right,
        isWholeLine: true,
      });

      const lineLen = doc.lineAt(v.startLine).text.length;

      editor.setDecorations(headerDecoration, [{ range: new vscode.Range(v.startLine, lineLen, v.startLine, lineLen) }]);
      editor.setDecorations(rangeDecoration, [{ range }]);

      this.activeViolations.push({ violation: v, headerDecoration, rangeDecoration });
    }

    this.diagCollection.set(doc.uri, diagnostics);

    this.changeListener = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() !== doc.uri.toString()) return;
      for (const change of e.contentChanges) {
        const toRemove = this.activeViolations.filter(
          (av) => change.range.start.line <= av.violation.endLine && change.range.end.line >= av.violation.startLine
        );
        toRemove.forEach((av) => this.removeViolation(av, e.document));
      }
    });

    this.outputChannel.appendLine('─'.repeat(60));
    this.outputChannel.appendLine(`✅ Compliance check complete. ${violations.length} issue(s) found.`);
    vscode.window.showWarningMessage(`${violations.length} compliance issue(s) found. See Problems panel.`);
  }

  private removeViolation(av: ActiveViolation, doc: vscode.TextDocument) {
    av.headerDecoration.dispose();
    av.rangeDecoration.dispose();
    this.activeViolations = this.activeViolations.filter((v) => v !== av);
    this.outputChannel.appendLine(`🔧 Violation [${av.violation.code}] cleared (code edited).`);

    const remaining = this.activeViolations.map((av) => {
      const v = av.violation;
      const endLine = Math.min(v.endLine, doc.lineCount - 1);
      const diag = new vscode.Diagnostic(
        new vscode.Range(v.startLine, 0, endLine, doc.lineAt(endLine).text.length),
        `[${v.code}] ${v.message.replace(/\n/g, ' | ')} — Fix: ${v.fix}`,
        vscode.DiagnosticSeverity.Error
      );
      diag.source = 'Legal Compliance';
      return diag;
    });
    this.diagCollection.set(doc.uri, remaining);
  }

  private clearAll() {
    this.diagCollection.clear();
    this.activeViolations.forEach((av) => {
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