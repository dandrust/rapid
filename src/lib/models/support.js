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

const ServiceType = {
  WEEKDAY: 14,
  FRIDAY: 13,
  SATURDAY: 3,
  SUNDAY: 4,
};

const SERVICE_LOOKUP = {
  [ServiceType.WEEKDAY]: "Weekday",
  [ServiceType.FRIDAY]: "Friday",
  [ServiceType.SATURDAY]: "Saturday",
  [ServiceType.SUNDAY]: "Sunday",
}

const Timeliness = {
    EARLY: "early",
    ON_TIME: "on_time",
    LATE: "late",
    UNKNOWN: "unknown"
};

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

export { lookupDirection, lookupServiceLabel, ServiceType, Timeliness };