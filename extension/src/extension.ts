import * as vscode from 'vscode';
import { OpenChatbotCommand } from './commands/openChatbot';
import { CheckComplianceCommand } from './commands/checkCompliance';

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel('Legal Compliance Assistant');
  context.subscriptions.push(outputChannel);

  const commands = [
    new OpenChatbotCommand(outputChannel),
    new CheckComplianceCommand(outputChannel)
  ];

  for (const cmd of commands) {
    context.subscriptions.push(
      vscode.commands.registerCommand(cmd.id, () => cmd.execute())
    );
  }
}

export function deactivate() {}
