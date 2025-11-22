import * as vscode from 'vscode';
import * as fs from 'fs/promises';

/**
 * Process a single file
 * For now, just outputs a test line to the output channel
 */
export async function processFile(fileUri: vscode.Uri, outputChannel: vscode.OutputChannel) {
  const fileName = fileUri.fsPath;
  try {
    // For now, just log a test message
    outputChannel.appendLine(`[TEST] Reading file ${fileName}`);

    // Future: read file content if needed
    // const content = await fs.readFile(fileName, 'utf8');
    // TODO: analyze content here
  } catch (err: any) {
    outputChannel.appendLine(`❌ Failed to process ${fileName}: ${err?.message || err}`);
  }
}
