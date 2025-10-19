function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(36); // unsigned + base36 for compactness
}

class Value {
  /*
    Generates a hash key representing the value of this object.

    @returns {string} A hash key.
  */
  get key() {
    const json = JSON.stringify(this, Object.keys(this).sort());
    return hashString(json);
  }

  /*
    Compares this to another object by value

    @param {Value} other - The other object to compare.
    @returns {boolean} True if the objects are equal by value, false otherwise.
  */
  equals(other) {
    return (
      other &&
      this.constructor === other.constructor &&
      this.key() === other.key()
    );
  }
}

export { Value };