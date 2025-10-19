import { lookupDirection } from "../lib/models/support.js";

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

export { DirectionalRoute, ScheduledStop };