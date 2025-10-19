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
  44: {} ,// crosstown, not sure!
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

class DirectionalRoute {
  constructor(route, trip) {
    this.routeId = route.id;
    this.routeNumber = route.shortName;
    this.name = route.longName;
    this.color = route.color;
    this.sortOrder = route.sortOrder;
    

    this.direction = DIRECTION_LOOKUP[Number(route.id)]
      ? DIRECTION_LOOKUP[Number(route.id)][Number(trip.directionId)]
      : null;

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