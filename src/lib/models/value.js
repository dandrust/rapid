import { hashString } from "../utils.js";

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