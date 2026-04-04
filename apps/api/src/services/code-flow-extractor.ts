import path from 'node:path';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ImportEntry {
  source: string;
  names: string[];
}

export interface ExportEntry {
  name: string;
  kind: 'function' | 'class' | 'variable' | 'type' | 'other';
  signature: string;
  line: number;
}

export interface FuncDef {
  name: string;
  signature: string;
  line: number;
  endLine: number;
  body: string;
}

export interface CallSite {
  callerFile: string;
  callerLine: number;
  calledName: string;
}

export interface FileAnalysis {
  path: string;
  language: string;
  imports: ImportEntry[];
  exports: ExportEntry[];
  functions: FuncDef[];
}

export interface ModuleFlowMap {
  files: FileAnalysis[];
  callSites: CallSite[];
  summary: string;
}

// ─── Language extractor interface ───────────────────────────────────────────

interface LanguageExtractor {
  extractImports(content: string): ImportEntry[];
  extractExports(content: string): ExportEntry[];
  extractFunctions(content: string): FuncDef[];
}

// ─── Extension → language mapping ───────────────────────────────────────────

const EXT_MAP: Record<string, string> = {
  '.ts': 'typescript', '.tsx': 'typescript', '.js': 'typescript', '.jsx': 'typescript',
  '.mts': 'typescript', '.mjs': 'typescript', '.cjs': 'typescript',
  '.py': 'python',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.c': 'c', '.h': 'c', '.cpp': 'c', '.hpp': 'c', '.cc': 'c', '.cxx': 'c',
};

const SUPPORTED_EXTENSIONS = new Set(Object.keys(EXT_MAP));

export function isSupportedFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return SUPPORTED_EXTENSIONS.has(ext);
}

export function getLanguage(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  return EXT_MAP[ext] ?? null;
}

export function calculateLanguageCoverage(filePaths: string[]): number {
  if (filePaths.length === 0) return 0;
  const supported = filePaths.filter(isSupportedFile).length;
  return Math.round((supported / filePaths.length) * 100);
}

// ─── TypeScript / JavaScript extractor ──────────────────────────────────────

const tsExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];

    // import { a, b } from 'source'
    // import X from 'source'
    // import * as X from 'source'
    const importRe = /import\s+(?:(?:\{([^}]+)\})|(?:\*\s+as\s+(\w+))|(\w+))(?:\s*,\s*(?:\{([^}]+)\}))?\s+from\s+['"]([^'"]+)['"]/g;
    let match;
    while ((match = importRe.exec(content)) !== null) {
      const names: string[] = [];
      if (match[1]) names.push(...match[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()!).filter(Boolean));
      if (match[2]) names.push(match[2]);
      if (match[3]) names.push(match[3]);
      if (match[4]) names.push(...match[4].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()!).filter(Boolean));
      imports.push({ source: match[5], names });
    }

    // require('source')
    const requireRe = /(?:const|let|var)\s+(?:(\w+)|(\{[^}]+\}))\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
    while ((match = requireRe.exec(content)) !== null) {
      const names = match[1] ? [match[1]] : match[2] ? match[2].replace(/[{}]/g, '').split(',').map((s) => s.trim()).filter(Boolean) : [];
      imports.push({ source: match[3], names });
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // export function name(...) or export async function name(...)
      const funcMatch = line.match(/export\s+(?:async\s+)?function\s+(\w+)\s*(\([^)]*\))/);
      if (funcMatch) {
        exports.push({ name: funcMatch[1], kind: 'function', signature: funcMatch[2], line: i + 1 });
        continue;
      }

      // export class Name
      const classMatch = line.match(/export\s+(?:abstract\s+)?class\s+(\w+)/);
      if (classMatch) {
        exports.push({ name: classMatch[1], kind: 'class', signature: '', line: i + 1 });
        continue;
      }

      // export const/let/var name
      const varMatch = line.match(/export\s+(?:const|let|var)\s+(\w+)/);
      if (varMatch) {
        exports.push({ name: varMatch[1], kind: 'variable', signature: '', line: i + 1 });
        continue;
      }

      // export type/interface
      const typeMatch = line.match(/export\s+(?:type|interface)\s+(\w+)/);
      if (typeMatch) {
        exports.push({ name: typeMatch[1], kind: 'type', signature: '', line: i + 1 });
        continue;
      }

      // export default function/class
      const defaultMatch = line.match(/export\s+default\s+(?:(?:async\s+)?function|class)\s+(\w+)/);
      if (defaultMatch) {
        exports.push({ name: defaultMatch[1], kind: 'function', signature: '', line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByBraces(content, [
      /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*(\([^)]*\))/,
      /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\([^)]*\)\s*(?::\s*\w+)?\s*=>/,
      /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?function/,
    ]);
  },
};

// ─── Python extractor ───────────────────────────────────────────────────────

const pythonExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];
    let match;

    // from X import Y, Z
    const fromRe = /^from\s+([\w.]+)\s+import\s+(.+)$/gm;
    while ((match = fromRe.exec(content)) !== null) {
      const names = match[2].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()!).filter(Boolean);
      imports.push({ source: match[1], names });
    }

    // import X, Y
    const importRe = /^import\s+([\w.,\s]+)$/gm;
    while ((match = importRe.exec(content)) !== null) {
      const names = match[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()!).filter(Boolean);
      imports.push({ source: names[0], names });
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    // Python doesn't have explicit exports; top-level defs are the "exports"
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // def name(...):
      const funcMatch = line.match(/^(?:async\s+)?def\s+(\w+)\s*(\([^)]*\))/);
      if (funcMatch && !funcMatch[1].startsWith('_')) {
        exports.push({ name: funcMatch[1], kind: 'function', signature: funcMatch[2], line: i + 1 });
        continue;
      }

      // class Name:
      const classMatch = line.match(/^class\s+(\w+)/);
      if (classMatch && !classMatch[1].startsWith('_')) {
        exports.push({ name: classMatch[1], kind: 'class', signature: '', line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByIndent(content, /^(?:async\s+)?def\s+(\w+)\s*(\([^)]*\))/);
  },
};

// ─── Go extractor ───────────────────────────────────────────────────────────

const goExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];
    let match;

    // import "pkg"
    const singleRe = /^import\s+"([^"]+)"/gm;
    while ((match = singleRe.exec(content)) !== null) {
      const parts = match[1].split('/');
      imports.push({ source: match[1], names: [parts[parts.length - 1]] });
    }

    // import ( "pkg1" \n "pkg2" )
    const blockRe = /import\s*\(([\s\S]*?)\)/g;
    while ((match = blockRe.exec(content)) !== null) {
      const lines = match[1].split('\n');
      for (const line of lines) {
        const pkgMatch = line.match(/(?:(\w+)\s+)?"([^"]+)"/);
        if (pkgMatch) {
          const alias = pkgMatch[1];
          const pkg = pkgMatch[2];
          const parts = pkg.split('/');
          imports.push({ source: pkg, names: [alias ?? parts[parts.length - 1]] });
        }
      }
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // func Name(...) or func (r *Receiver) Name(...)
      const funcMatch = line.match(/^func\s+(?:\([^)]*\)\s+)?([A-Z]\w*)\s*(\([^)]*\))/);
      if (funcMatch) {
        exports.push({ name: funcMatch[1], kind: 'function', signature: funcMatch[2], line: i + 1 });
        continue;
      }

      // type Name struct/interface
      const typeMatch = line.match(/^type\s+([A-Z]\w*)\s+(struct|interface)/);
      if (typeMatch) {
        exports.push({ name: typeMatch[1], kind: typeMatch[2] === 'struct' ? 'class' : 'type', signature: '', line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByBraces(content, [
      /^func\s+(?:\([^)]*\)\s+)?(\w+)\s*(\([^)]*\))/,
    ]);
  },
};

// ─── Rust extractor ─────────────────────────────────────────────────────────

const rustExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];
    let match;

    // use crate::module::item;
    // use std::collections::HashMap;
    const useRe = /^use\s+([\w:]+(?:::\{[^}]+\})?)\s*;/gm;
    while ((match = useRe.exec(content)) !== null) {
      const full = match[1];
      const parts = full.split('::');
      const last = parts[parts.length - 1];
      const names = last.startsWith('{')
        ? last.replace(/[{}]/g, '').split(',').map((s) => s.trim()).filter(Boolean)
        : [last];
      imports.push({ source: full, names });
    }

    // mod module_name;
    const modRe = /^(?:pub\s+)?mod\s+(\w+)\s*;/gm;
    while ((match = modRe.exec(content)) !== null) {
      imports.push({ source: match[1], names: [match[1]] });
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // pub fn name(...)
      const funcMatch = line.match(/pub\s+(?:async\s+)?fn\s+(\w+)\s*(\([^)]*\))/);
      if (funcMatch) {
        exports.push({ name: funcMatch[1], kind: 'function', signature: funcMatch[2], line: i + 1 });
        continue;
      }

      // pub struct Name
      const structMatch = line.match(/pub\s+struct\s+(\w+)/);
      if (structMatch) {
        exports.push({ name: structMatch[1], kind: 'class', signature: '', line: i + 1 });
        continue;
      }

      // pub enum Name
      const enumMatch = line.match(/pub\s+enum\s+(\w+)/);
      if (enumMatch) {
        exports.push({ name: enumMatch[1], kind: 'type', signature: '', line: i + 1 });
        continue;
      }

      // pub trait Name
      const traitMatch = line.match(/pub\s+trait\s+(\w+)/);
      if (traitMatch) {
        exports.push({ name: traitMatch[1], kind: 'type', signature: '', line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByBraces(content, [
      /(?:pub\s+)?(?:async\s+)?fn\s+(\w+)\s*(\([^)]*\))/,
    ]);
  },
};

// ─── Java extractor ─────────────────────────────────────────────────────────

const javaExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];
    let match;

    const importRe = /^import\s+(?:static\s+)?([\w.]+(?:\.\*)?)\s*;/gm;
    while ((match = importRe.exec(content)) !== null) {
      const parts = match[1].split('.');
      const last = parts[parts.length - 1];
      imports.push({ source: match[1], names: [last] });
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // public class/interface/enum Name
      const classMatch = line.match(/public\s+(?:abstract\s+)?(?:class|interface|enum)\s+(\w+)/);
      if (classMatch) {
        exports.push({ name: classMatch[1], kind: 'class', signature: '', line: i + 1 });
        continue;
      }

      // public [static] ReturnType methodName(...)
      const methodMatch = line.match(/public\s+(?:static\s+)?(?:[\w<>\[\]]+)\s+(\w+)\s*(\([^)]*\))/);
      if (methodMatch) {
        exports.push({ name: methodMatch[1], kind: 'function', signature: methodMatch[2], line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByBraces(content, [
      /(?:public|private|protected)\s+(?:static\s+)?(?:[\w<>\[\]]+)\s+(\w+)\s*(\([^)]*\))/,
    ]);
  },
};

// ─── C/C++ extractor ────────────────────────────────────────────────────────

const cExtractor: LanguageExtractor = {
  extractImports(content: string): ImportEntry[] {
    const imports: ImportEntry[] = [];
    let match;

    const includeRe = /^#include\s+[<"]([^>"]+)[>"]/gm;
    while ((match = includeRe.exec(content)) !== null) {
      const parts = match[1].split('/');
      imports.push({ source: match[1], names: [parts[parts.length - 1]] });
    }

    return imports;
  },

  extractExports(content: string): ExportEntry[] {
    const exports: ExportEntry[] = [];
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Function declarations: ReturnType FuncName(params)
      // Heuristic: line starts with a type, has a name, and has parens
      const funcMatch = line.match(/^(?:(?:static|extern|inline|const|unsigned|signed|void|int|char|float|double|long|short|bool|auto|struct\s+\w+|class\s+\w+|[\w:]+)\s+)+(\w+)\s*(\([^)]*\))\s*[{;]/);
      if (funcMatch && !['if', 'for', 'while', 'switch', 'return'].includes(funcMatch[1])) {
        exports.push({ name: funcMatch[1], kind: 'function', signature: funcMatch[2], line: i + 1 });
        continue;
      }

      // struct/class Name
      const structMatch = line.match(/^(?:typedef\s+)?(?:struct|class)\s+(\w+)/);
      if (structMatch) {
        exports.push({ name: structMatch[1], kind: 'class', signature: '', line: i + 1 });
      }
    }

    return exports;
  },

  extractFunctions(content: string): FuncDef[] {
    return extractFunctionsByBraces(content, [
      /^(?:(?:static|extern|inline|const|unsigned|signed|void|int|char|float|double|long|short|bool|auto|[\w:*&]+)\s+)+(\w+)\s*(\([^)]*\))\s*\{/,
    ]);
  },
};

// ─── Extractor registry ─────────────────────────────────────────────────────

const extractors: Record<string, LanguageExtractor> = {
  typescript: tsExtractor,
  python: pythonExtractor,
  go: goExtractor,
  rust: rustExtractor,
  java: javaExtractor,
  c: cExtractor,
};

function getExtractor(filePath: string): LanguageExtractor | null {
  const lang = getLanguage(filePath);
  return lang ? (extractors[lang] ?? null) : null;
}

// ─── Shared helpers ─────────────────────────────────────────────────────────

const MAX_FUNC_LINES = 50;

function extractFunctionsByBraces(content: string, patterns: RegExp[]): FuncDef[] {
  const lines = content.split('\n');
  const functions: FuncDef[] = [];

  for (let i = 0; i < lines.length; i++) {
    for (const pattern of patterns) {
      const match = lines[i].match(pattern);
      if (!match) continue;

      const name = match[1];
      const signature = match[2] ?? '';
      const startLine = i + 1;

      // Find the function body by tracking brace depth
      let depth = 0;
      let foundOpen = false;
      let endLine = startLine;
      const bodyLines: string[] = [];

      for (let j = i; j < lines.length && j < i + 200; j++) {
        const line = lines[j];
        for (const ch of line) {
          if (ch === '{') { depth++; foundOpen = true; }
          if (ch === '}') depth--;
        }
        if (j > i) bodyLines.push(line);
        if (foundOpen && depth === 0) {
          endLine = j + 1;
          break;
        }
      }

      const body = bodyLines.slice(0, MAX_FUNC_LINES).join('\n');
      functions.push({ name, signature, line: startLine, endLine, body });
      break;
    }
  }

  return functions;
}

function extractFunctionsByIndent(content: string, pattern: RegExp): FuncDef[] {
  const lines = content.split('\n');
  const functions: FuncDef[] = [];

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(pattern);
    if (!match) continue;

    const name = match[1];
    const signature = match[2] ?? '';
    const startLine = i + 1;
    const baseIndent = lines[i].search(/\S/);
    const bodyLines: string[] = [];

    // Python: function body is everything with greater indentation
    for (let j = i + 1; j < lines.length; j++) {
      const line = lines[j];
      if (line.trim() === '') { bodyLines.push(''); continue; }
      const indent = line.search(/\S/);
      if (indent <= baseIndent) break;
      bodyLines.push(line);
    }

    const endLine = startLine + bodyLines.length;
    const body = bodyLines.slice(0, MAX_FUNC_LINES).join('\n');
    functions.push({ name, signature, line: startLine, endLine, body });
  }

  return functions;
}

// ─── Main analysis functions ────────────────────────────────────────────────

export function analyzeFile(filePath: string, content: string): FileAnalysis | null {
  const extractor = getExtractor(filePath);
  if (!extractor) return null;

  const language = getLanguage(filePath)!;

  return {
    path: filePath,
    language,
    imports: extractor.extractImports(content),
    exports: extractor.extractExports(content),
    functions: extractor.extractFunctions(content),
  };
}

export function findCallSites(
  analyses: FileAnalysis[],
  fileContents: Map<string, string>,
): CallSite[] {
  // Collect all exported names across all files
  const exportedNames = new Set<string>();
  for (const analysis of analyses) {
    for (const exp of analysis.exports) {
      if (exp.kind !== 'type') {
        exportedNames.add(exp.name);
      }
    }
  }

  const callSites: CallSite[] = [];

  for (const [filePath, content] of fileContents) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Skip import/use/include lines
      if (/^\s*(import|from|use|#include|require)/.test(line)) continue;

      for (const name of exportedNames) {
        // Match function calls: name( or name<...>(
        if (line.includes(name) && new RegExp(`\\b${escapeRegex(name)}\\s*[(<]`).test(line)) {
          callSites.push({ callerFile: filePath, callerLine: i + 1, calledName: name });
        }
      }
    }
  }

  return callSites;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ─── Flow map builder ───────────────────────────────────────────────────────

export function buildFlowMap(
  analyses: FileAnalysis[],
  callSites: CallSite[],
): ModuleFlowMap {
  // Build call site index: calledName -> [{ callerFile, callerLine }]
  const callIndex = new Map<string, Array<{ file: string; line: number }>>();
  for (const cs of callSites) {
    if (!callIndex.has(cs.calledName)) callIndex.set(cs.calledName, []);
    callIndex.get(cs.calledName)!.push({ file: cs.callerFile, line: cs.callerLine });
  }

  const summaryParts: string[] = [];

  for (const analysis of analyses) {
    const importSources = analysis.imports.map((imp) => imp.source).join(', ');
    const exportLines: string[] = [];

    for (const exp of analysis.exports) {
      if (exp.kind === 'type') continue;
      const callers = callIndex.get(exp.name) ?? [];
      const callerStr = callers.length > 0
        ? ` -> called by: ${callers.map((c) => `${c.file}:${c.line}`).join(', ')}`
        : '';
      exportLines.push(`  exports: ${exp.name}${exp.signature}${callerStr}`);
    }

    summaryParts.push(
      `${analysis.path} -> imports: ${importSources || '(none)'}` +
      (exportLines.length > 0 ? '\n' + exportLines.join('\n') : ''),
    );
  }

  return {
    files: analyses,
    callSites,
    summary: summaryParts.join('\n\n'),
  };
}

// ─── Snippet selection ──────────────────────────────────────────────────────

const MAX_SNIPPETS = 5;

export interface CodeSnippet {
  filePath: string;
  functionName: string;
  line: number;
  endLine: number;
  body: string;
}

export function selectKeySnippets(
  analyses: FileAnalysis[],
  callSites: CallSite[],
): CodeSnippet[] {
  // Score each function by importance:
  // - How many times it's called externally (popularity)
  // - How many outbound calls it makes (orchestrator)
  // - Body size (larger = more logic)

  const callCounts = new Map<string, number>();
  for (const cs of callSites) {
    callCounts.set(cs.calledName, (callCounts.get(cs.calledName) ?? 0) + 1);
  }

  const allFunctions: Array<{ analysis: FileAnalysis; func: FuncDef; score: number }> = [];

  for (const analysis of analyses) {
    for (const func of analysis.functions) {
      const externalCalls = callCounts.get(func.name) ?? 0;
      const bodySize = func.body.split('\n').length;
      const score = externalCalls * 3 + bodySize;
      allFunctions.push({ analysis, func, score });
    }
  }

  // Sort by score descending, take top N
  allFunctions.sort((a, b) => b.score - a.score);

  // Ensure diversity: don't pick multiple functions from the same file unless necessary
  const selected: CodeSnippet[] = [];
  const filesUsed = new Set<string>();

  for (const entry of allFunctions) {
    if (selected.length >= MAX_SNIPPETS) break;
    // Prefer diverse files first pass
    if (filesUsed.has(entry.analysis.path) && selected.length < Math.min(MAX_SNIPPETS, analyses.length)) {
      continue;
    }
    filesUsed.add(entry.analysis.path);
    selected.push({
      filePath: entry.analysis.path,
      functionName: entry.func.name,
      line: entry.func.line,
      endLine: entry.func.endLine,
      body: entry.func.body,
    });
  }

  // Second pass: fill remaining slots without diversity constraint
  if (selected.length < MAX_SNIPPETS) {
    for (const entry of allFunctions) {
      if (selected.length >= MAX_SNIPPETS) break;
      if (selected.some((s) => s.filePath === entry.analysis.path && s.functionName === entry.func.name)) continue;
      selected.push({
        filePath: entry.analysis.path,
        functionName: entry.func.name,
        line: entry.func.line,
        endLine: entry.func.endLine,
        body: entry.func.body,
      });
    }
  }

  return selected;
}

// ─── Module summary helpers ──────────────────────────────────────────────────

function findEntryPoints(flowMap: ModuleFlowMap): string[] {
  const modulePaths = new Set(flowMap.files.map((f) => f.path));
  const entries: string[] = [];

  for (const file of flowMap.files) {
    for (const exp of file.exports) {
      if (exp.kind === 'type') continue;
      // An entry point is an export called from outside this module
      const calledExternally = flowMap.callSites.some(
        (cs) => cs.calledName === exp.name && !modulePaths.has(cs.callerFile),
      );
      if (calledExternally) {
        entries.push(`${exp.name}${exp.signature} (${file.path})`);
      }
    }
  }
  return entries;
}

function collectExternalImports(flowMap: ModuleFlowMap): string[] {
  const modulePaths = new Set(flowMap.files.map((f) => f.path));
  const externalSources = new Set<string>();

  for (const file of flowMap.files) {
    for (const imp of file.imports) {
      // Skip relative imports that resolve to files within the module
      if (imp.source.startsWith('.')) {
        // Rough check: if any module file ends with the import source, it's internal
        const isInternal = flowMap.files.some((f) =>
          f.path.includes(imp.source.replace(/^\.\//, '').replace(/^\.\.\//, '')),
        );
        if (isInternal) continue;
      }
      externalSources.add(imp.source);
    }
  }
  return [...externalSources].sort();
}

function buildCallChains(flowMap: ModuleFlowMap): string[] {
  // Build a directed graph of internal calls: caller -> callee
  const modulePaths = new Set(flowMap.files.map((f) => f.path));
  const exportNames = new Set<string>();
  for (const file of flowMap.files) {
    for (const exp of file.exports) {
      if (exp.kind !== 'type') exportNames.add(exp.name);
    }
  }

  // Internal call edges: function A (in this module) calls function B (in this module)
  const edges = new Map<string, Set<string>>();
  for (const cs of flowMap.callSites) {
    if (!modulePaths.has(cs.callerFile)) continue;
    if (!exportNames.has(cs.calledName)) continue;
    // Find which exported function in the caller file contains this call
    const callerFile = flowMap.files.find((f) => f.path === cs.callerFile);
    if (!callerFile) continue;
    const callerFunc = callerFile.functions.find(
      (fn) => cs.callerLine >= fn.line && cs.callerLine <= fn.endLine,
    );
    const callerName = callerFunc?.name ?? path.basename(cs.callerFile);
    if (callerName === cs.calledName) continue; // skip self-calls
    if (!edges.has(callerName)) edges.set(callerName, new Set());
    edges.get(callerName)!.add(cs.calledName);
  }

  if (edges.size === 0) return [];

  // Build chains starting from entry-point-like functions (those not called by others internally)
  const allCallees = new Set<string>();
  for (const targets of edges.values()) {
    for (const t of targets) allCallees.add(t);
  }
  const roots = [...edges.keys()].filter((k) => !allCallees.has(k));
  if (roots.length === 0) roots.push(...edges.keys()); // fallback: all callers

  const chains: string[] = [];
  const visited = new Set<string>();

  for (const root of roots) {
    if (visited.has(root)) continue;
    const chain: string[] = [root];
    visited.add(root);
    let current = root;
    while (edges.has(current)) {
      const targets = [...edges.get(current)!];
      const next = targets.find((t) => !visited.has(t));
      if (!next) break;
      chain.push(next);
      visited.add(next);
      current = next;
    }
    if (chain.length > 1) {
      chains.push(chain.join(' → '));
    }
  }
  return chains.slice(0, 5); // limit to top 5 chains
}

// ─── Content markdown builder ───────────────────────────────────────────────

export function buildContentMarkdown(
  flowMap: ModuleFlowMap,
  snippets: CodeSnippet[],
): string {
  const parts: string[] = [];

  // Module summary: high-level role for better quiz question generation
  parts.push('## Module Summary\n');

  const entryPoints = findEntryPoints(flowMap);
  if (entryPoints.length > 0) {
    parts.push(`Entry points: ${entryPoints.join(', ')}`);
  }

  const externalImports = collectExternalImports(flowMap);
  if (externalImports.length > 0) {
    parts.push(`Depends on: ${externalImports.join(', ')}`);
  }

  const chains = buildCallChains(flowMap);
  if (chains.length > 0) {
    parts.push(`\nKey call chains:`);
    for (const chain of chains) {
      parts.push(`  ${chain}`);
    }
  }

  parts.push('\n## File Structure & Flow\n');
  parts.push(flowMap.summary);

  if (snippets.length > 0) {
    parts.push('\n\n## Key Code Snippets\n');
    for (const snippet of snippets) {
      parts.push(`### ${snippet.filePath}:${snippet.line}-${snippet.endLine} — ${snippet.functionName}`);
      parts.push('```');
      parts.push(snippet.body);
      parts.push('```\n');
    }
  }

  return parts.join('\n');
}
