import * as vscode from 'vscode';
import { OpenChatbotCommand } from './commands/openChatbot';
import { CheckComplianceCommand } from './commands/checkCompliance';
import { UpdateLegalDocsCommand } from './commands/updateLegalDocs';
import { ComplianceDiffProvider } from './commands/ComplianceDiffProvider';

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');

  // Register Diff Provider for virtual documents
  const diffProvider = new ComplianceDiffProvider();
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider('compliance-fix', diffProvider)
  );

  // Initialize commands
  const checkComplianceCmd = new CheckComplianceCommand(outputChannel, diffProvider);
  const openChatbotCmd = new OpenChatbotCommand(outputChannel);
  const updateLegalDocsCmd = new UpdateLegalDocsCommand(outputChannel);

  // Register main commands
  context.subscriptions.push(
    vscode.commands.registerCommand(openChatbotCmd.id, () => openChatbotCmd.execute())
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(checkComplianceCmd.id, () => checkComplianceCmd.execute())
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(updateLegalDocsCmd.id, () => updateLegalDocsCmd.execute())
  );

  // Register diff-related commands
  context.subscriptions.push(
    vscode.commands.registerCommand('legalComplianceAssistant.showFixes', () => {
      checkComplianceCmd.showFixes();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('legalComplianceAssistant.applyDiffFix', () => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        checkComplianceCmd.applyDiff(editor);
      }
    })
  );

  console.log('✅ Legal Compliance Assistant activated');
}

export function deactivate() {
  console.log('Legal Compliance Assistant deactivated');
}