// Namen des Paares: erst die Braut, dann der Braeutigam.

// "Elif & Jonas" → ["Elif", "Jonas"]; null, wenn der Titel keine zwei Namen hat.
export function splitNames(title: string): [string, string] | null {
  const parts = title.split(/\s*(?:&|\+|\bund\b|\bve\b|\band\b)\s*/i).filter(Boolean);
  return parts.length === 2 ? [parts[0], parts[1]] : null;
}

// "Elif & Jonas" → ["E", "J"]. Trennt an &, +, "und", "ve", "and".
export function initialsFrom(nameOne?: string, nameTwo?: string): [string, string] {
  let one = nameOne?.trim() ?? "";
  let two = nameTwo?.trim() ?? "";
  if (one && !two) [one, two] = splitNames(one) ?? [one, ""];
  const first = (s: string) => (s ? Array.from(s)[0].toLocaleUpperCase("de-DE") : "");
  return [first(one) || "E", first(two) || "J"];
}
