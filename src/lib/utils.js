function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(36); // unsigned + base36 for compactness
}

function msSinceMidnight(h, m, s) {
  return ((h * 60 + m) * 60 + s) * 1000;
}

export { msSinceMidnight, hashString };