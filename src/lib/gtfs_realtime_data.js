class GtfsRealtimeData {
  #tripUpdateFeed;

  constructor({ tripUpdateFeed }) {
    this.#tripUpdateFeed = tripUpdateFeed;
    Object.freeze(this);
  }

  get tripUpdateFeed() {
    return this.#tripUpdateFeed;
  }

  get updatedAt() {
    const header = this.#tripUpdateFeed.header;
    if (header && header.timestamp) {
      return new Date(header.timestamp * 1000);
    }
    return null;
  }
}

export { GtfsRealtimeData };