export type DiffKind = "equal" | "remove" | "add";

export interface DiffPart {
  type: DiffKind;
  text: string;
}

function tokenize(value: string): string[] {
  return value.split(/(\s+)/).filter((part) => part.length > 0);
}

function lcsTable(a: string[], b: string[]): number[][] {
  const rows = a.length;
  const cols = b.length;
  const table: number[][] = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let i = 1; i <= rows; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      table[i]![j] = a[i - 1] === b[j - 1] ? table[i - 1]![j - 1]! + 1 : Math.max(table[i - 1]![j]!, table[i]![j - 1]!);
    }
  }
  return table;
}

export function wordDiff(original: string, suggested: string): DiffPart[] {
  if (original === suggested) return original ? [{ type: "equal", text: original }] : [];
  const a = tokenize(original);
  const b = tokenize(suggested);
  const table = lcsTable(a, b);
  const parts: DiffPart[] = [];
  let i = a.length;
  let j = b.length;
  const raw: DiffPart[] = [];
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      raw.push({ type: "equal", text: a[i - 1]! });
      i -= 1;
      j -= 1;
    } else if (table[i - 1]![j]! >= table[i]![j - 1]!) {
      raw.push({ type: "remove", text: a[i - 1]! });
      i -= 1;
    } else {
      raw.push({ type: "add", text: b[j - 1]! });
      j -= 1;
    }
  }
  while (i > 0) {
    raw.push({ type: "remove", text: a[i - 1]! });
    i -= 1;
  }
  while (j > 0) {
    raw.push({ type: "add", text: b[j - 1]! });
    j -= 1;
  }
  raw.reverse();
  for (const part of raw) {
    const last = parts[parts.length - 1];
    if (last && last.type === part.type) last.text += part.text;
    else parts.push({ ...part });
  }
  return parts;
}
