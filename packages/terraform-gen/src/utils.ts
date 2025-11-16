/**
 * Normalize field names from camelCase or PascalCase to snake_case
 */
export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`).replace(/^_/, '');
}

/**
 * Normalize an object's keys to snake_case
 */
export function normalizeKeys(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    result[toSnakeCase(key)] = value;
  }
  return result;
}

/**
 * Indent HCL content
 */
export function indent(content: string, spaces = 2): string {
  const indentStr = ' '.repeat(spaces);
  return content
    .split('\n')
    .map((line) => (line.trim() ? indentStr + line : line))
    .join('\n');
}

/**
 * Format HCL block
 */
export function hclBlock(type: string, labels: string[], content: string): string {
  const labelStr = labels.map((l) => `"${l}"`).join(' ');
  return `${type} ${labelStr} {\n${indent(content)}\n}`;
}

/**
 * Convert a value to HCL representation
 */
export function toHCLValue(value: any): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'string') {
    return `"${value.replace(/"/g, '\\"')}"`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return `[${value.map(toHCLValue).join(', ')}]`;
  }
  if (typeof value === 'object') {
    // For complex objects, use jsonencode
    return `jsonencode(${JSON.stringify(value, null, 2)})`;
  }
  return String(value);
}

/**
 * Build HCL attribute lines
 */
export function hclAttributes(attrs: Record<string, any>): string {
  return Object.entries(attrs)
    .filter(([_, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${toSnakeCase(k)} = ${toHCLValue(v)}`)
    .join('\n');
}

/**
 * Extract resource identifier from params
 */
export function extractResourceId(params: Record<string, any>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = params[key] || params[toSnakeCase(key)];
    if (value && typeof value === 'string') {
      return value;
    }
  }
  return null;
}
