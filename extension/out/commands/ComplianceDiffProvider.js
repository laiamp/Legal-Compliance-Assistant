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
exports.ComplianceDiffProvider = void 0;
const vscode = __importStar(require("vscode"));
class ComplianceDiffProvider {
    constructor() {
        // Evento para notificar a VS Code cuando el contenido virtual cambia
        this.onDidChangeEmitter = new vscode.EventEmitter();
        this.onDidChange = this.onDidChangeEmitter.event;
        // Almacén temporal: URI (string) -> Contenido del archivo completo (string)
        this.contentMap = new Map();
    }
    // Método obligatorio: VS Code llama a esto cuando intenta leer un archivo con esquema 'compliance-fix'
    provideTextDocumentContent(uri) {
        return this.contentMap.get(uri.toString()) || "";
    }
    // Método helper para guardar la propuesta de la IA
    registerDiffContent(uri, content) {
        this.contentMap.set(uri.toString(), content);
        this.onDidChangeEmitter.fire(uri); // Avisar a VS Code que refresque
    }
}
exports.ComplianceDiffProvider = ComplianceDiffProvider;
//# sourceMappingURL=ComplianceDiffProvider.js.map