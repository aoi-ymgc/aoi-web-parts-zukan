// A bounded optimal string alignment distance. A distance beyond the cutoff
// is irrelevant, so only visit cells inside the edit band.
export function typoDistance(query: string, word: string) {
  const limit = query.length >= 12 ? 2 : 1;
  if (Math.abs(query.length - word.length) > limit) return Infinity;

  const outside = limit + 1;
  let earlier = new Uint8Array(word.length + 1);
  let previous = new Uint8Array(word.length + 1);
  let current = new Uint8Array(word.length + 1);
  for (let column = 0; column <= Math.min(limit + 1, word.length); column++) {
    previous[column] = column;
  }
  for (let row = 1; row <= query.length; row++) {
    const start = Math.max(1, row - limit);
    const end = Math.min(word.length, row + limit);
    current[start - 1] = start === 1 ? row : outside;
    if (end < word.length) current[end + 1] = outside;
    let minimum = current[start - 1];
    for (let column = start; column <= end; column++) {
      let value = Math.min(previous[column] + 1, current[column - 1] + 1,
        previous[column - 1] + Number(query[row - 1] !== word[column - 1]));
      if (row > 1 && column > 1 && query[row - 1] === word[column - 2] && query[row - 2] === word[column - 1]) {
        value = Math.min(value, earlier[column - 2] + 1);
      }
      current[column] = value;
      minimum = Math.min(minimum, value);
    }
    if (minimum > limit) return Infinity;
    const reusable = earlier;
    earlier = previous;
    previous = current;
    current = reusable;
  }
  return previous[word.length] <= limit ? previous[word.length] : Infinity;
}
