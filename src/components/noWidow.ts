/**
 * Keeps a paragraph from ending on a stray word or two: its last words are
 * joined with no-break spaces until at least `min` characters go down to the
 * last line together — about a third of a line at the site's reading
 * measures, short enough to still fit a phone's line. (`text-wrap: pretty`,
 * set on paragraphs in globals.css, only stops a single word being left.)
 */
export function noWidow(text: string, min = 34) {
  const words = text.split(" ");
  if (words.length < 8) return text;
  let tail = words.pop() ?? "";
  while (words.length > 4 && tail.length < min) tail = `${words.pop()} ${tail}`;
  return `${words.join(" ")} ${tail}`;
}
