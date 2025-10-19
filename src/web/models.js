import { hashString } from "../lib/utils.js";

const SOUTHBOUND = "SB";
const NORTHBOUND = "NB";
const EASTBOUND = "EB";
const WESTBOUND = "WB";

const OUTBOUND = 0;
const INBOUND = 1;

const DIRECTION_LOOKUP = {
  1: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  2: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  3: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  4: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  5: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  6: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  7: {
    [OUTBOUND]: WESTBOUND, // out
    [INBOUND]: EASTBOUND // in
  },
  8: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  9: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
  10: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  11: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
  12: {
    [OUTBOUND]: WESTBOUND, // out
    [INBOUND]: EASTBOUND // in
  },
  13: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
  14: {
    [OUTBOUND]: WESTBOUND,
    [INBOUND]: EASTBOUND
  },
  15: {
    [OUTBOUND]: WESTBOUND,
    [INBOUND]: EASTBOUND
  },
  24: {}, // crosstown, not sure!
  27: {}, // circle
  28: {}, // crosstown, not sure!
  33: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
  34: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
  37: "",
  44: {},// crosstown, not sure!
  45: "",
  48: "",
  51: "",
  52: "",
  55: "",
  60: "",
  85: "",
  90: {
    [OUTBOUND]: SOUTHBOUND,
    [INBOUND]: NORTHBOUND
  },
  100: {
    [OUTBOUND]: NORTHBOUND,
    [INBOUND]: SOUTHBOUND
  },
};

const SERVICE_LOOKUP = {
  14: "Weekday",
  13: "Friday",
  3: "Saturday",
  4: "Sunday",
}

function lookupServiceLabel(serviceId) {
  return SERVICE_LOOKUP[Number(serviceId)] || "Unknown";
}

function lookupDirection(routeId, directionId) {
  const routeDirections = DIRECTION_LOOKUP[Number(routeId)];
  if (routeDirections) {
    return routeDirections[Number(directionId)] || null;
  }
  return null;
}

function scheduleKey(routeId, directionId, serviceId) {
  return `${routeId}-${directionId}-${serviceId}`;
}

class DirectionalRoute {
  constructor(route, trip) {
    this.routeId = route.id;
    this.routeNumber = route.shortName;
    this.name = route.longName;
    this.color = route.color;
    this.sortOrder = route.sortOrder;
    this.direction = lookupDirection(route.id, trip.directionId);
    this.destination = trip.headsign;

    Object.freeze(this);
  }
}

class ScheduledStop {
  constructor(stopTime, trip) {
    this.tripId = trip.id;
    this.stopId = stopTime.stopId;
    this.arrivalTime = stopTime.arrivalTime;
    this.departureTime = stopTime.departureTime;

    // TODO: remove after debuging
    this.stopTime = stopTime;
    this.trip = trip;

    Object.freeze(this);
  }
}

class Schedule {
  constructor(route, directionId, serviceId, trips) {
    this.route = route;
    this.directionId = directionId;
    this.serviceId = serviceId;

    this.direction = lookupDirection(route.id, directionId);

    this.trips = trips;

    Object.freeze(this);
  }

  get id_key() {
    return scheduleKey(this.route.id, this.directionId, this.serviceId);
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

export { DirectionalRoute, ScheduledStop, Schedule, scheduleKey, TripDefinition, ScheduledArrival };