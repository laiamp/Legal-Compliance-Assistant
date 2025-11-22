import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  const output = vscode.window.createOutputChannel('Workspace Files');
  context.subscriptions.push(output);

  const disposable = vscode.commands.registerCommand('legalComplianceAssistant.showFiles', async () => {
    output.clear();
    output.appendLine(`Workspace file listing started at ${new Date().toLocaleString()}\n`);
    // Create (or reuse) a terminal named "Workspace Files" and show it
    const termName = 'Workspace Files';
    let terminal = vscode.window.terminals.find(t => t.name === termName);
    if (!terminal) {
      terminal = vscode.window.createTerminal(termName);
    }
    terminal.show(true);

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
      vscode.window.showWarningMessage('No workspace open.');
      output.appendLine('No workspace open.');
      return;
    }

    // Find files in workspace. Exclude large dirs:
    // pattern: all files with an extension or no extension; ignore common heavy dirs
    const exclude = '{**/node_modules/**,**/.git/**,**/dist/**,**/out/**,**/__pycache__/**}';
    try {
      // Use a high maxResults; findFiles streams results internally
      const uris = await vscode.workspace.findFiles('**/*', exclude, 100000);
      output.appendLine(`Found ${uris.length} files:\n`);
      // Print to Output channel (reliable)
      for (const u of uris) {
        const p = u.fsPath;
        output.appendLine(p);
      }

      // Also echo each path in the integrated terminal (one echo per file).
      // We escape double quotes to avoid broken commands.
      for (const u of uris) {
        const p = u.fsPath.replace(/"/g, '\\"');
        // Use echo so it works on Windows & Unix.
        terminal.sendText(`echo "${p}"`);
      }

      vscode.window.showInformationMessage(`Listed ${uris.length} files (Output -> "Workspace Files" and Terminal -> "${termName}")`);
    } catch (err: any) {
      output.appendLine(`Error while listing files: ${err?.message || String(err)}`);
      vscode.window.showErrorMessage('Failed to list workspace files — see output for details.');
    }
  });

  context.subscriptions.push(disposable);
}

export function deactivate() {
  // nothing to cleanup
}
