import * as vscode from 'vscode';
import { OpenChatbotCommand } from './commands/openChatbot';
import { CheckComplianceCommand } from './commands/checkCompliance';
import { UpdateLegalDocsCommand } from './commands/updateLegalDocs';
import { ComplianceDiffProvider } from './commands/ComplianceDiffProvider'; // 1. Importar el Provider

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');
  context.subscriptions.push(outputChannel);

  // 2. Instanciar y registrar el Proveedor de Documentos Virtuales
  // Esto permite que VS Code entienda los archivos que empiezan con 'compliance-fix://'
  const diffProvider = new ComplianceDiffProvider();
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider('compliance-fix', diffProvider)
  );

  // 3. Instanciar los comandos
  // Nota: CheckComplianceCommand ahora recibe 2 argumentos (channel + diffProvider)
  const checkComplianceCmd = new CheckComplianceCommand(outputChannel, diffProvider);
  const openChatbotCmd = new OpenChatbotCommand(outputChannel);
  const updateLegalDocsCmd = new UpdateLegalDocsCommand(outputChannel);

  // 4. Registrar comandos principales
  const commands = [
    openChatbotCmd,
    checkComplianceCmd,
    updateLegalDocsCmd
  ];

  for (const cmd of commands) {
    context.subscriptions.push(
      vscode.commands.registerCommand(cmd.id, () => cmd.execute())
    );
  }

  // 5. Registrar comandos auxiliares para el flujo de Diff (Fixes)
  // Estos son llamados desde la interfaz o menús, y usan la instancia 'checkComplianceCmd'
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

  console.log('✅ Legal Compliance Assistant activado correctamente.');
}

export function deactivate() {}