import { msSinceMidnight } from "./time";

class Engine {
  constructor({ routes, trips, stopTimes, stops, calendarDates }) {
    // Index entities by their ids
    this.routesById = new Map(routes.map((route) => [route.id, route]));
    this.tripsById = new Map(trips.map((trip) => [trip.id, trip]));
    this.stopsById = new Map(stops.map((stop) => [stop.id, stop]));
    this.calendarDatesByDate = new Map(calendarDates.map((date) => [date.date.date, date]));

    // Index stop times by tripId and stopId
    const { byTripId, byStopId } = this.#indexStopTimes(stopTimes);
    this.stopTimesByTripId = byTripId;
    this.stopTimesByStopId = byStopId;

    this.tripIdsByRouteId = this.#indexTripsIdsByRouteId(trips);

    this.stopIdsByRouteId = this.#indexStopIdsByRouteId(
      this.tripIdsByRouteId,
      this.stopTimesByTripId
    );

    this.routeIdsByStopId = this.#indexRouteIdsByStopId(
      this.tripIdsByRouteId,
      this.stopTimesByTripId
    );

    this.tripIdsByServiceId = this.#indexTripIdsByServiceId(trips);

    Object.freeze(this);
  }

  getRoutesForStop(stopId) {
    const routeIds = this.routeIdsByStopId.get(stopId) || new Set();
    return Array.from(routeIds).map((routeId) => this.routesById.get(routeId));
  }

  getStop(stopId) {
    return this.stopsById.get(stopId);
  }

  /**
   * Provides upcoming stop time (and related trip and route) information for a given stop within a specified time window.
   * @param {string} stopId 
   * @param {string} date - in YYYYMMDD format
   * @param {number} timeMs - milliseconds since midnight
   * @param {number} windowMs 
   * @returns {Array} - An array of objects each containing stopTime, trip, and route information. 
   */
  getUpcomingStopTimesForStop(stopId, date, timeMs, windowMs = 2 * 60 * 60 * 1000) {
    const calendarDate = this.calendarDatesByDate.get(date);

    const stopTimes = this.stopTimesByStopId.get(stopId) || [];
    // const now = new Date();
    // const nowMs = msSinceMidnight(now.getHours(), now.getMinutes(), now.getSeconds());
    const untilMs = timeMs + windowMs;

    return stopTimes
      .filter(st => { // filter for trips being serviced on this date
        const trip = this.tripsById.get(st.tripId);
        return trip.serviceId === calendarDate.serviceId;
      })
      .filter(st => { // filter for stop times within the time window
        const stMs = st.departureTime.toMilliseconds;
        return stMs > timeMs && stMs <= untilMs;
      })
      .map(st => {
        const trip = this.tripsById.get(st.tripId);
        const route = this.routesById.get(trip.routeId);

        return {
          stopTime: st,
          trip: trip,
          route: route,
        }
      });
  }

  get debug() {
    return {
      routesById: this.routesById,
      tripsById: this.tripsById,
      stopsById: this.stopsById,
      stopTimesByTripId: this.stopTimesByTripId,
      stopTimesByStopId: this.stopTimesByStopId,
      tripIdsByRouteId: this.tripIdsByRouteId,
      stopIdsByRouteId: this.stopIdsByRouteId,
      routeIdsByStopId: this.routeIdsByStopId,
      tripIdsByServiceId: this.tripIdsByServiceId,
    };
  }

  /*
    Indexes stop times by their trip IDs and stop IDs.

    @param {StopTime[]} stopTimes - An array of StopTime objects.
    @returns {Object} An object containing two maps: byTrip and byStop.
    @returns {Map<TripId, StopTime[]>} byTrip - Arrays of StopTime objects indexed by Trip ID.
    @returns {Map<StopId, StopTime[]>} byStop - Arrays of StopTime objects indexed by Stop ID.
  */
  #indexStopTimes(stopTimes) {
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

    return {
      byTripId: stopTimes.reduce(insertStopTimeIntoMapByTripId, new Map()),
      byStopId: stopTimes.reduce(insertStopTimeIntoMapByStopId, new Map()),
    };
  }

  /*
    Indexes trips by their route IDs.

    @param {Trip[]} trips - An array of Trip objects.
    @returns {Map<RouteId, TripId[]>} - Arrays of Trip IDs indexed by Route ID.
  */
  #indexTripsIdsByRouteId(trips) {
    const insertTripIdIntoMapByRouteId = (map, trip) => {
      const routeId = trip.routeId;

      if (!map.has(routeId)) map.set(routeId, []);
      map.get(routeId).push(trip.id);
      return map;
    };

    return trips.reduce(insertTripIdIntoMapByRouteId, new Map());
  }

  /*
    Indexes stopIds by their routeIDs that have those stops.

    @param {Map<RouteId, TripId[]>} tripsByRoute - A map of Trip IDs indexed by Route ID.
    @param {Map<TripId, StopTime[]>} stopTimesByTrip - A map of StopTime objects indexed by Trip ID.
    @returns {Map<RouteId, Set<StopId>>} Stop IDs indexed by Route ID.
  */
  #indexStopIdsByRouteId(tripsIdsByRoute, stopTimesByTripId) {
    const routeStopsMap = new Map();

    tripsIdsByRoute.forEach((trips, routeId) => {
      const stopIds = new Set();

      trips.forEach((tripId) => {
        const stopTimes = stopTimesByTripId.get(tripId) || [];
        stopTimes.forEach((stopTime) => {
          stopIds.add(stopTime.stopId);
        });
      });

      routeStopsMap.set(routeId, stopIds);
    });

    return routeStopsMap;
  }

  /*
    Indexes routeIds by stopIDs that are situated on those routes.
    @param {Map<RouteId, TripId[]>} tripsByRoute - A map of Trip IDs indexed by Route ID.
    @param {Map<TripId, StopTime[]>} stopTimesByTrip - A map of StopTime objects indexed by Trip ID.
    @returns {Map<StopId, Set<RouteId>>} - A map of Sets of Route IDs indexed by Stop ID.
  */
  #indexRouteIdsByStopId(tripsByRouteId, stopTimesByTripId) {
    const stopRoutesMap = new Map();

    tripsByRouteId.forEach((trips, routeId) => {
      trips.forEach((tripId) => {
        const stopTimes = stopTimesByTripId.get(tripId) || [];

        stopTimes.forEach((stopTime) => {
          const stopId = stopTime.stopId;
          if (!stopRoutesMap.has(stopId)) {
            stopRoutesMap.set(stopId, new Set());
          }
          stopRoutesMap.get(stopId).add(routeId);
        });
      });
    });

    return stopRoutesMap;
  }

  /**
   * Index trips by their service ids.
   * @param {Array} trips
   * @returns {Map<string, string[]>} - A map of serviceId to array of tripIds
   */
  #indexTripIdsByServiceId(trips) {
    const serviceIdMap = new Map();

    trips.forEach((trip) => {
      const serviceId = trip.serviceId;
      if (!serviceIdMap.has(serviceId)) {
        serviceIdMap.set(serviceId, []);
      }
      serviceIdMap.get(serviceId).push(trip.id);
    });

    return serviceIdMap;
  }
}

export { Engine };