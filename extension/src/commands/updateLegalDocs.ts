import * as vscode from 'vscode';

export class UpdateLegalDocsCommand {
  id = 'legalComplianceAssistant.updateLegalDocs';

  constructor(private outputChannel: vscode.OutputChannel) {}

  execute() {
  }
}