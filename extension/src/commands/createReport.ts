import * as vscode from 'vscode';
import * as path from 'path';

export class CreateReportCommand {
	id = 'legalComplianceAssistant.createReport';

	constructor(private outputChannel: vscode.OutputChannel) {}

	async execute() {
		if (!vscode.workspace.workspaceFolders?.length) {
			vscode.window.showWarningMessage('Open a folder or workspace to run Create Report.');
			return;
		}

		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showWarningMessage('Open a file to run Create Report.');
			return;
		}

		const doc = editor.document;
		const code = doc.getText();
        const docFileName = path.basename(doc.fileName, path.extname(doc.fileName)); // Obtiene el nombre del archivo sin extensión

		this.outputChannel.appendLine('─'.repeat(60));
		this.outputChannel.appendLine(`📄 Creating report for: ${doc.uri.fsPath}`);
		this.outputChannel.show(true);

		try {
			this.outputChannel.appendLine('🔄 Sending code to backend `/create_report`...');

			const resp = await fetch('http://127.0.0.1:8000/create_report', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code }),
			});

			if (!resp.ok) {
				const text = await resp.text().catch(() => '');
				this.outputChannel.appendLine(`❌ Backend error ${resp.status}: ${text}`);
				vscode.window.showErrorMessage('Failed to create report. See output for details.');
				return;
			}
            
						const rawBody = await resp.text();

						// Try to parse JSON responses that may contain the report (either a raw string or an object)
						let reportMarkdown: string = rawBody;
						try {
							const parsed = JSON.parse(rawBody);
							if (typeof parsed === 'string') {
								reportMarkdown = parsed;
							} else if (parsed && typeof parsed.report === 'string') {
								reportMarkdown = parsed.report;
							}
						} catch (_) {
							// not JSON — keep rawBody
							reportMarkdown = rawBody;
						}

						// Convert escaped newline/tab sequences (literal backslash + n) into real characters
						reportMarkdown = reportMarkdown
							.replace(/\\r\\n/g, '\r\n')
							.replace(/\\n/g, '\n')
							.replace(/\\t/g, '\t');

						if (!reportMarkdown || reportMarkdown.trim().length < 50) { // Check for meaningful content
								this.outputChannel.appendLine('⚠️ Reporte recibido vacío o demasiado corto.');
								vscode.window.showWarningMessage('El reporte generado está vacío. El análisis puede haber fallado.');
								return;
						}

            const reportFileName = `${docFileName}_Compliance_Report_${new Date().toISOString().slice(0, 10)}.md`;
            const reportUri = vscode.Uri.file(path.join(vscode.workspace.rootPath || doc.uri.fsPath, reportFileName));

            const fileContent = Buffer.from(reportMarkdown, 'utf8');
            await vscode.workspace.fs.writeFile(reportUri, fileContent);

            this.outputChannel.appendLine(`✅ Reporte guardado exitosamente en: ${reportUri.fsPath}`);

            const document = await vscode.workspace.openTextDocument(reportUri);
            await vscode.window.showTextDocument(document);


		} catch (e) {
			const error = e as Error;
			this.outputChannel.appendLine(`💥 Network error: ${error.message}`);
			vscode.window.showErrorMessage('Network connection failed. Ensure the backend server is running.');
		}
	}
}

export default CreateReportCommand;