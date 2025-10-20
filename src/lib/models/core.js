import { hashString } from "../utils.js";
import { lookupDirection, lookupServiceLabel, Timeliness } from "./support.js";

class RouteDirection {
  #stringRepresentation;

  constructor(route, directionId, destination) {
    this.route = route;
    this.directionId = directionId;
    this.direction = lookupDirection(route.id, directionId);

    this.destination = destination;

    Object.freeze(this);
  }

  static key(route, trip) {
    return `${route.id}-${trip.directionId}`;
  }

  toString() {
    if (!this.#stringRepresentation) {
      this.#stringRepresentation = `${this.route.longName} ${this.direction}`;
    }
    return this.#stringRepresentation;
  }

  get label() {
    return this.toString();
  }

  get key() {
    return RouteDirection.key(this.route, this);
  }
}

class Schedule {
  constructor(routeDirection, serviceId, trips) {
    this.routeDirection = routeDirection;
    this.serviceId = serviceId;
    this.trips = trips;

    Object.freeze(this);
  }

  static scheduleKey(routeId, directionId, serviceId) {
    return `${routeId}-${directionId}-${serviceId}`;
  }

  get id_key() {
    return Schedule.scheduleKey(this.routeDirection.route.id, this.routeDirection.directionId, this.serviceId);
  }

  toString() {
    return `${this.routeDirection.toString()} (${lookupServiceLabel(this.serviceId)})`;
  }

  get label() {
    return this.toString();
  }
}

class TripDefinition {
  #orderedStopTimes;
  #signature;
  #stopIdSet;

  // This class is a wrapper around an array of PlannedStop objects (derived from stop times) for a trip
  // The objects should be ordered by the caller before construction
  constructor(plannedStops) {
    this.#orderedStopTimes = plannedStops;
    this.startTime = plannedStops[0]?.arrivalTime || null;
    this.endTime = plannedStops[plannedStops.length - 1]?.arrivalTime || null;

    Object.freeze(plannedStops);
    Object.freeze(this);
  }

  static fromStopTimes(stopTimes) {
    const plannedStops =
      this
        .#orderStopTimes(stopTimes)
        .map((st) => PlannedStop.fromStopTime(st));

    return new TripDefinition(plannedStops);
  }

  static #orderStopTimes(collection) {
    return collection.sort((a, b) => (Number(a.stopSequence) - Number(b.stopSequence)));
  }

  get plannedStops() {
    return this.#orderedStopTimes;
  }

  includesStopId(stopId) {
    if (!this.#stopIdSet) {
      this.#stopIdSet = new Set(this.#orderedStopTimes.map((st) => st.stopId));
    }
    return this.#stopIdSet.has(stopId);
  }

  get signature() {
    if (!this.#signature) {
      this.#signature = TripDefinition.#computeSignature(this.#orderedStopTimes);
    }
    return this.#signature;
  }

  static #computeSignature(ordered) {
    const parts = ordered.map((st) => PlannedStop.keyForStopTime(st));
    const signatureString = parts.join("|");
    return hashString(signatureString);
  }

  static signatureForStopTimes(stopTimes) {
    const ordered = this.#orderStopTimes(stopTimes);

    return this.#computeSignature(ordered);
  }
}

class PlannedStop {
  #hash;

  constructor({ arrivalTime, stopId, stopSequence }) {
    this.arrivalTime = arrivalTime;
    this.stopId = stopId;
    this.stopSequence = stopSequence;
    Object.freeze(this);
  }

  static fromStopTime(stopTime) {
    return new PlannedStop({
      arrivalTime: stopTime.arrivalTime,
      stopId: stopTime.stopId,
      stopSequence: stopTime.stopSequence
    });
  }

  static keyForStopTime(stopTime) {
    return this.#computeKey(stopTime.stopId, stopTime.arrivalTime, stopTime.stopSequence);
  }

  static #computeKey(stopId, arrivalTime, stopSequence) {
    const string = `${stopId}-${arrivalTime.toString()}-${stopSequence}`;
    return hashString(string);
  }

  get key() {
    if (!this.#hash) {
      this.#hash = PlannedStop.#computeKey(this.stopId, this.arrivalTime, this.stopSequence);
    }
    return this.#hash;
  }
}

class PlannedTripStop {
  constructor(plannedStop, tripId) {
    this.plannedStop = plannedStop;
    this.tripId = tripId;

    Object.freeze(this);
  }
}

class Arrival {
  tripId;                 // string
  stopId;                 // string
  plannedArrivalTime;     // Date
  anticipatedArrivalTime; // Date | null
  delayInSeconds;         // number | null
  #hasRealtimeData;       // boolean

  constructor(date, plannedTripStop, arrivalUpdate) {
    this.tripId = plannedTripStop.tripId;
    this.stopId = plannedTripStop.stopId;

    this.plannedArrivalTime = this.applyArrivalTimeToDate(date, plannedTripStop.plannedArrivalTime);

    this.#hasRealtimeData = arrivalUpdate != null;
    if (this.#hasRealtimeData) {
      this.anticipatedArrivalTime = arrivalUpdate.arrivalTime;
      this.delayInSeconds = arrivalUpdate.arrivalDelay;
    }
  }

  applyArrivalTimeToDate(originalDate, arrivalTime) {
    const date = new Date(originalDate.getTime());
    const timeMsSinceMidnight = arrivalTime.toMilliseconds();

    // Reset to midnight
    date.setHours(0, 0, 0, 0);

    // Add the arrival time
    date.setTime(date.getTime() + timeMsSinceMidnight);

    return date;
  }

  get timeliness() {
    if (!this.#hasRealtimeData) return Timeliness.UNKNOWN;
    if (this.delayInSeconds < 0) return Timeliness.EARLY;
    if (this.delayInSeconds === 0) return Timeliness.ON_TIME;
    if (this.delayInSeconds <= 300) return Timeliness.LATE;
    return Timeliness.UNKNOWN;
  }
}

export { Schedule, TripDefinition, PlannedStop, RouteDirection, PlannedTripStop, Arrival };