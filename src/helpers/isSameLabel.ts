/** GitHub ignores case in label names, so 'Conflict' and 'conflict' are the same label. */
export function isSameLabel(a: string | undefined, b: string): boolean {
  return a?.toLowerCase() === b.toLowerCase();
}
