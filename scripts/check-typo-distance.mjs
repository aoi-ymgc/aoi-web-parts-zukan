import assert from "node:assert/strict";
import { typoDistance } from "../data/search-typos.ts";

function fullDistance(query, word) {
  const rows = [Array.from({ length: word.length + 1 }, (_, column) => column)];
  for (let row = 1; row <= query.length; row++) {
    rows[row] = [row];
    for (let column = 1; column <= word.length; column++) {
      const replace = rows[row - 1][column - 1] + Number(query[row - 1] !== word[column - 1]);
      const swap = row > 1 && column > 1 && query[row - 1] === word[column - 2] && query[row - 2] === word[column - 1]
        ? rows[row - 2][column - 2] + 1 : Infinity;
      rows[row][column] = Math.min(replace, swap, rows[row][column - 1] + 1, rows[row - 1][column] + 1);
    }
  }
  const actual = rows[query.length][word.length];
  return actual <= (query.length >= 12 ? 2 : 1) ? actual : Infinity;
}

const short = [""];
for (let length = 1; length <= 6; length++) {
  for (const word of short.filter((word) => word.length === length - 1)) short.push(word + "あ", word + "b");
}
const long = ["scrollintoview", "queryselectorall", "intersectionobserver"];
const cases = [...short, ...long.flatMap((word) => [word, "z" + word, word + "zz", word.slice(1), word.slice(0, -2),
  word[1] + word[0] + word.slice(2), word.slice(0, 4) + "xx" + word.slice(6)])];
let pairs = 0;
for (const query of cases) {
  for (const word of cases) {
    assert.equal(typoDistance(query, word), fullDistance(query, word), JSON.stringify({ query, word }));
    pairs++;
  }
}
console.log(JSON.stringify({ pairs }));
