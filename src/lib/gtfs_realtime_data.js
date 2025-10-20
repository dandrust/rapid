class GtfsRealtimeData {
  #tripUpdateFeed;

  constructor({ tripUpdateFeed }) {
    this.#tripUpdateFeed = tripUpdateFeed;
  }

  get tripUpdateFeed() {
    return this.#tripUpdateFeed;
  }
}

export { GtfsRealtimeData };