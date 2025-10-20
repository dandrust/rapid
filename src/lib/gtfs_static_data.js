/**
 * This class provides access to static GTFS data and methods to query it.
 */
class GtfsStaticData {
  #routesIdxById;
  #tripsIdxById;
  #stopTimesIdxByTripId;
  #stopTimesIdxByStopId;
  #stopsIdxById;
  #calendarDatesIdxByDate;

  constructor({ routes, trips, stopTimes, stops, calendarDates }) {
    this.routes = routes;
    this.trips = trips;
    this.stopTimes = stopTimes;
    this.stops = stops;
    this.calendarDates = calendarDates;

    Object.freeze(this);
  }

  #indexRoutesById() {
    this.#routesIdxById = new Map(this.routes.map((r) => [r.id, r]));
  }
  
  lookupRouteById(routeId) {
    if (!this.#routesIdxById) this.#indexRoutesById();
    return this.#routesIdxById.get(routeId);
  }

  #indexTripsById() {
    this.#tripsIdxById = new Map(this.trips.map((t) => [t.id, t]));
  }

  lookupTripById(tripId) {
    if (!this.#tripsIdxById) this.#indexTripsById();
    return this.#tripsIdxById.get(tripId);
  }

  #indexStopsById() {
    this.#stopsIdxById = new Map(this.stops.map((s) => [s.id, s]));
  }

  lookupStopById(stopId) {
    if (!this.#stopsIdxById) this.#indexStopsById();
    return this.#stopsIdxById.get(stopId);
  }

  #indexCalendarDatesByDate() {
    this.#calendarDatesIdxByDate = new Map(this.calendarDates.map((cd) => [cd.date.date, cd]));
  }

  lookupCalendarDateByDate(date) {
    if (!this.#calendarDatesIdxByDate) this.#indexCalendarDatesByDate();
    return this.#calendarDatesIdxByDate.get(date);
  }

  /*
    Indexes stop times by their trip IDs and stop IDs.

    @param {StopTime[]} stopTimes - An array of StopTime objects.
    @returns {Object} An object containing two maps: byTrip and byStop.
    @returns {Map<TripId, StopTime[]>} byTrip - Arrays of StopTime objects indexed by Trip ID.
    @returns {Map<StopId, StopTime[]>} byStop - Arrays of StopTime objects indexed by Stop ID.
  */
  #indexStopTimes() {
    const insertStopTimeIntoMapByTripId = (map, stopTime) => {
      const tripId = stopTime.tripId;
      if (!map.has(tripId)) map.set(tripId, []);
      map.get(tripId).push(stopTime);
      return map;
    };

    const insertStopTimeIntoMapByStopId = (map, stopTime) => {
      const stopId = stopTime.stopId;
      if (!map.has(stopId)) map.set(stopId, []);
      map.get(stopId).push(stopTime);
      return map;
    };

    this.#stopTimesIdxByTripId = this.stopTimes.reduce(insertStopTimeIntoMapByTripId, new Map());
    this.#stopTimesIdxByStopId = this.stopTimes.reduce(insertStopTimeIntoMapByStopId, new Map());
  }

  get stopTimesByTripId() {
    if (!this.#stopTimesIdxByTripId) this.#indexStopTimes();

    return this.#stopTimesIdxByTripId;
  }

  lookupStopTimesByTripId(tripId) {
    if (!this.#stopTimesIdxByTripId) this.#indexStopTimes();
    return this.#stopTimesIdxByTripId.get(tripId);
  }

  lookupStopTimesByStopId(stopId) {
    if (!this.#stopTimesIdxByStopId) this.#indexStopTimes();
    return this.#stopTimesIdxByStopId.get(stopId);
  }
}

export { GtfsStaticData };