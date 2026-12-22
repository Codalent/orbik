/**
 * Compiles a pattern whose only special character is `*`, for any run of characters, into a test.
 *
 * Not a regular expression, because the patterns are other people's: a site's robots.txt, or what
 * somebody typed as a source's pages to leave out. `*` as `[^]*` looks harmless, but each one the
 * pattern repeats multiplies the ways a path can fail to match, and the engine tries them all: a
 * robots.txt with nineteen in a row held a worker's thread for days on one path. Here the text
 * between the stars is looked for left to right, each piece at the first place it fits, and nothing
 * is ever tried again. The first place is always as good as a later one, since a star can take up
 * whatever lies between, so the answer is the one a regular expression would give.
 *
 * @param {string} pattern text to match literally, with `*` for any run of characters
 * @param {object} [options]
 * @param {boolean} [options.prefix=false] match a text that only starts with the pattern, rather
 *   than one the pattern covers to its end
 * @returns {(text: string) => boolean}
 */
export function compileWildcard(pattern, { prefix = false } = {}) {
  const [first, ...rest] = pattern.split("*");
  if (!rest.length) return prefix ? (text) => text.startsWith(first) : (text) => text === first;

  // What must stand at the very end, when the end counts. The rest only has to be found in order.
  const last = prefix ? "" : rest.pop();
  // Between two stars side by side there is nothing to look for: a run of them means what one does.
  const middle = rest.filter(Boolean);

  return (text) => {
    if (!text.startsWith(first)) return false;
    let from = first.length;
    for (const piece of middle) {
      const at = text.indexOf(piece, from);
      if (at === -1) return false;
      from = at + piece.length;
    }
    return text.length - last.length >= from && text.endsWith(last);
  };
}
