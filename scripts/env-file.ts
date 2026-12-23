export function parse(text: string): Record<string, string> {
  return Object.fromEntries(text.split(/\r?\n/).flatMap((l) => {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(l.trim());
    return m ? [[m[1], m[2].replace(/^"(.*)"$/, "$1")]] : [];
  }));
}
