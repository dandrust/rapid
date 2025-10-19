import { Value } from '../value.js';
import { msSinceMidnight } from '../time.js';

function coerceGtfsTime(time) {
  if (typeof time === 'string') {
    return new GtfsTime(time);
  } else if (time instanceof GtfsTime) {
    return time;
  } else {
    throw new Error('time must be a string or GtfsTime');
  }
}

function coerceGtfsDate(date) {
  if (typeof date === 'string') {
    return new GtfsDate(date);
  } else if (date instanceof GtfsDate) {
    return date;
  } else {
    throw new Error('date must be a string or GtfsDate');
  }
}


class Trip extends Value {
  constructor({id, routeId, serviceId, headsign, blockId, directionId}) {
    super();
    this.id = id;
    this.routeId = routeId;
    this.serviceId = serviceId;
    this.headsign = headsign;
    this.blockId = blockId;
    this.directionId = directionId;
    Object.freeze(this);
  }
}

class StopTime extends Value {
  constructor({tripId, arrivalTime, departureTime, stopId, stopSequence}) {
    super();
    this.tripId = tripId;
    this.stopId = stopId;
    this.arrivalTime = coerceGtfsTime(arrivalTime);
    this.departureTime = coerceGtfsTime(departureTime);
    this.stopSequence = Number(stopSequence);
    Object.freeze(this);
  }
}

class Route extends Value {
  constructor({id, shortName, longName, color, sortOrder}) {
    super();
    this.id = id;
    this.shortName = shortName;
    this.longName = longName;
    this.color = color;
    this.sortOrder = Number(sortOrder);
    Object.freeze(this);
  }
}

class Stop extends Value {
  constructor({id, name}) {
    super();

    this.id = id;
    this.name = name;
    Object.freeze(this);
  }
}

class CalendarDate extends Value {
  constructor({serviceId, date}) {
    super();
    this.serviceId = serviceId;
    this.date = coerceGtfsDate(date);

    Object.freeze(this);
  }
}

class GtfsTime extends Value {
  constructor(value) {
    super();
    if (typeof value !== 'string') throw new Error('GtfsTime can only hold string values');

    const v = value.trim();
    if (v.length === 0) throw new Error('GtfsTime cannot be empty');
    if (!/^\d{1,2}:\d{2}:\d{2}$/.test(v)) throw new Error('GtfsTime must be in "HH:MM:SS" format (got "' + value + '")');

    this.time = v;
  }

  get toMilliseconds() {
    const [h, m, s] = this.time.split(':').map(Number);
    return msSinceMidnight(h, m, s);
  }

  toString() {
    return String(this.time);
  }
}

class GtfsDate extends Value {
  constructor(value) {
    super();
    if (typeof value !== 'string') throw new Error('GtfsDate can only hold string values');

    const v = value.trim();
    if (!/^\d{4}\d{2}\d{2}$/.test(v)) throw new Error('GtfsDate must be in "YYYYMMDD" format (got "' + value + '")');

    this.date = v;
  }

  toString() {
    return String(this.date);
  }
}

export { Trip, StopTime, Route, Stop, CalendarDate };