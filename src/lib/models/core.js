import { hashString } from "../utils.js";
import { lookupDirection, lookupServiceLabel } from "./support.js";

class Schedule {
  constructor(route, directionId, serviceId, trips) {
    this.route = route;
    this.directionId = directionId;
    this.serviceId = serviceId;

    this.direction = lookupDirection(route.id, directionId);

    this.trips = trips;

    Object.freeze(this);
  }

  static scheduleKey(routeId, directionId, serviceId) {
    return `${routeId}-${directionId}-${serviceId}`;
  }

  get id_key() {
    return Schedule.scheduleKey(this.route.id, this.directionId, this.serviceId);
  }

  toString() {
    return `${this.route.longName} ${this.direction} (${lookupServiceLabel(this.serviceId)})`;
  }

  get label() {
    return this.toString();
  }
}

class TripDefinition {
  #orderedStopTimes;
  #signature;

  // This class is a wrapper around an array of ScheduledArrival objects (derived from stop times) for a trip
  // The objects should be ordered by the caller before construction
  constructor(scheduledArrivals) {
    this.#orderedStopTimes = scheduledArrivals;
    this.startTime = scheduledArrivals[0]?.arrivalTime || null;

    Object.freeze(scheduledArrivals);
    Object.freeze(this);
  }

  static fromStopTimes(stopTimes) {
    const scheduledArrivals =
      this
        .#orderStopTimes(stopTimes)
        .map((st) => ScheduledArrival.fromStopTime(st));

    return new TripDefinition(scheduledArrivals);
  }

  static #orderStopTimes(collection) {
    return collection.sort((a, b) => (Number(a.stopSequence) - Number(b.stopSequence)));
  }

  get scheduledArrivals() {
    return this.#orderedStopTimes;
  }

  get signature() {
    if (!this.#signature) {
      this.#signature = TripDefinition.#computeSignature(this.#orderedStopTimes);
    }
    return this.#signature;
  }

  static #computeSignature(ordered) {
    const parts = ordered.map((st) => ScheduledArrival.keyForStopTime(st));
    const signatureString = parts.join("|");
    return hashString(signatureString);
  }

  static signatureForStopTimes(stopTimes) {
    const ordered = this.#orderStopTimes(stopTimes);

    return this.#computeSignature(ordered);
  }
}

class ScheduledArrival {
  #hash;

  constructor({ arrivalTime, stopId }) {
    this.arrivalTime = arrivalTime;
    this.stopId = stopId;
    Object.freeze(this);
  }

  static fromStopTime(stopTime) {
    return new ScheduledArrival({
      arrivalTime: stopTime.arrivalTime,
      stopId: stopTime.stopId
    });
  }

  static keyForStopTime(stopTime) {
    return this.#computeKey(stopTime.stopId, stopTime.arrivalTime);
  }

  static #computeKey(stopId, arrivalTime) {
    const string = `${stopId}-${arrivalTime.toString()}`;
    return hashString(string);
  }

  get key() {
    if (!this.#hash) {
      this.#hash = ScheduledArrival.#computeKey(this.stopId, this.arrivalTime);
    }
    return this.#hash;
  }
}

export { Schedule, TripDefinition, ScheduledArrival };