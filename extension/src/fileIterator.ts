import * as vscode from 'vscode';

export interface IterateOptions {
  excludePatterns?: string[];
  extensions?: string[];
}

/**
 * Iterate over all workspace files matching extensions and excluding some patterns
 * Calls `callback` for each file
 */
export async function iterateWorkspaceFiles(
  options: IterateOptions,
  callback: (fileUri: vscode.Uri) => Promise<void>
) {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    vscode.window.showWarningMessage('No workspace open.');
    return;
  }

  const exclude = options.excludePatterns?.join(',') || '';

  // Glob pattern: **/* for all files
  const uris = await vscode.workspace.findFiles('**/*', exclude, 100000);

  for (const uri of uris) {
    if (options.extensions && options.extensions.length > 0) {
      const ext = uri.fsPath.substring(uri.fsPath.lastIndexOf('.'));
      if (!options.extensions.includes(ext)) continue;
    }
    await callback(uri);
  }
}
