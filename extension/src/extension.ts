import * as vscode from 'vscode';
import { iterateWorkspaceFiles } from './fileIterator';
import { processFile } from './fileProcessor';

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');
  context.subscriptions.push(outputChannel);

  const disposable = vscode.commands.registerCommand(
    'legalComplianceAssistant.checkCompliance',
    async () => {
      outputChannel.clear();
      outputChannel.show(true);
      outputChannel.appendLine('📁 Starting workspace file processing...\n');

      try {
        await iterateWorkspaceFiles(
          { excludePatterns: ['**/node_modules/**','**/.git/**','**/dist/**','**/out/**'],
            extensions: ['.ts','.js','.py','.java'] // can be empty for all
          },
          async (fileUri: vscode.Uri) => {
            await processFile(fileUri, outputChannel);
          }
        );
        outputChannel.appendLine('\n✅ Finished processing workspace files.');
      } catch (err: any) {
        outputChannel.appendLine(`❌ Error: ${err?.message || err}`);
      }
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
