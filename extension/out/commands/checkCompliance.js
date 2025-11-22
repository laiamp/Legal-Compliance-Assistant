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
// Fake API call - replace with real endpoint
async function fetchComplianceErrors(fileContent, filePath) {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    // Fake response based on file content
    const lines = fileContent.split('\n');
    const lineCount = lines.length;
    if (lineCount < 3)
        return [];
    const possibleErrors = [
        { code: 'ISO-27001-A.9.4', message: 'Access control violation: Potential hardcoded credentials detected in this block.' },
        { code: 'GDPR-Art.32', message: 'Data protection issue: Personal data handling without proper encryption context.' },
        { code: 'SOC2-CC6.1', message: 'Logical access control: Insufficient input validation in this code section.' },
        { code: 'PCI-DSS-3.4', message: 'Cardholder data exposure: Sensitive data may be rendered unprotected.' },
        { code: 'HIPAA-164.312', message: 'PHI transmission: This section lacks audit logging for data access.' },
        { code: 'ISO-27001-A.12.6', message: 'Technical vulnerability: Deprecated API usage detected in this range.' },
        { code: 'NIST-SC-8', message: 'Transmission confidentiality: Unencrypted data transfer pattern identified.' },
        { code: 'SOX-302', message: 'Financial data integrity: Missing validation controls for monetary calculations.' },
    ];
    const violations = [];
    const usedRanges = [];
    const count = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < count; i++) {
        let startLine = 0, endLine = 0, attempts = 0;
        do {
            startLine = Math.floor(Math.random() * (lineCount - 2));
            endLine = startLine + Math.floor(Math.random() * Math.min(8, lineCount - startLine - 1)) + 1;
            attempts++;
        } while (usedRanges.some(([s, e]) => startLine <= e && endLine >= s) && attempts < 20);
        if (attempts >= 20)
            continue;
        usedRanges.push([startLine, endLine]);
        const err = possibleErrors[Math.floor(Math.random() * possibleErrors.length)];
        violations.push({ startLine, endLine, ...err });
    }
    return violations.sort((a, b) => a.startLine - b.startLine);
    /* Real implementation would be:
    const response = await fetch('https://api.compliance-checker.com/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: fileContent, filePath }),
    });
    const data: ApiResponse = await response.json();
    return data.violations;
    */
}
class CheckComplianceCommand {
    constructor(outputChannel) {
        this.outputChannel = outputChannel;
        this.id = 'legalComplianceAssistant.checkCompliance';
        this.diagCollection = vscode.languages.createDiagnosticCollection('legalCompliance');
        this.activeViolations = [];
        this.changeListener = null;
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
        // Fetch violations from API
        this.outputChannel.appendLine('🔄 Fetching compliance analysis...');
        let violations;
        try {
            violations = await fetchComplianceErrors(doc.getText(), doc.uri.fsPath);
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
            this.outputChannel.appendLine(`      ${v.message}\n`);
            const range = new vscode.Range(v.startLine, 0, v.endLine, doc.lineAt(v.endLine).text.length);
            const diag = new vscode.Diagnostic(range, `[${v.code}] ${v.message}`, vscode.DiagnosticSeverity.Error);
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
            const hoverMsg = new vscode.MarkdownString(`**⚠️ ${v.code}**\n\n${v.message}\n\n_Lines ${v.startLine + 1}–${v.endLine + 1}_`);
            editor.setDecorations(headerDecoration, [{ range: new vscode.Range(v.startLine, lineLen, v.startLine, lineLen), hoverMessage: hoverMsg }]);
            editor.setDecorations(rangeDecoration, [{ range, hoverMessage: hoverMsg }]);
            this.activeViolations.push({ violation: v, headerDecoration, rangeDecoration });
        }
        this.diagCollection.set(doc.uri, diagnostics);
        this.changeListener = vscode.workspace.onDidChangeTextDocument((e) => {
            if (e.document.uri.toString() !== doc.uri.toString())
                return;
            for (const change of e.contentChanges) {
                const toRemove = this.activeViolations.filter((av) => change.range.start.line <= av.violation.endLine && change.range.end.line >= av.violation.startLine);
                toRemove.forEach((av) => this.removeViolation(av, e.document));
            }
        });
        this.outputChannel.appendLine('─'.repeat(60));
        this.outputChannel.appendLine(`✅ Compliance check complete. ${violations.length} issue(s) found.`);
        vscode.window.showWarningMessage(`${violations.length} compliance issue(s) found. See Problems panel.`);
    }
    removeViolation(av, doc) {
        av.headerDecoration.dispose();
        av.rangeDecoration.dispose();
        this.activeViolations = this.activeViolations.filter((v) => v !== av);
        this.outputChannel.appendLine(`🔧 Violation [${av.violation.code}] cleared (code edited).`);
        const remaining = this.activeViolations.map((av) => {
            const v = av.violation;
            const endLine = Math.min(v.endLine, doc.lineCount - 1);
            const diag = new vscode.Diagnostic(new vscode.Range(v.startLine, 0, endLine, doc.lineAt(endLine).text.length), `[${v.code}] ${v.message}`, vscode.DiagnosticSeverity.Error);
            diag.source = 'Legal Compliance';
            return diag;
        });
        this.diagCollection.set(doc.uri, remaining);
    }
    clearAll() {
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
exports.CheckComplianceCommand = CheckComplianceCommand;
//# sourceMappingURL=checkCompliance.js.map