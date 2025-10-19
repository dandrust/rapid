// TODO: depedency direction is off here!
import { Schedule, TripDefinition, RouteDirection } from "./models/core.js";
import { msSinceMidnight } from "./utils.js";

class GtfsStaticData {
  #routesIdxById;
  #tripsIdxById;
  // #stopTimesIdxByTripId;
  // #stopTimesIdxByStopId;
  #stopsIdxById;
  #calendarDatesIdxByDate;

  constructor({ routes, trips, stopTimes, stops, calendarDates }) {
    this.routes = routes;
    this.trips = trips;
    this.stopTimes = stopTimes;
    this.stops = stops;
    this.calendarDates = calendarDates;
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

  get debug() {
    return {
      routesById: this.#routesIdxById,
      tripsById: this.#tripsIdxById,
      stopsById: this.#stopsIdxById,
      calendarDatesByDate: this.#calendarDatesIdxByDate
    };
  }
}

class Engine {
  #tripDefinitionsBySignature = new Map();
  #schedules; // will be Schedule[]
  #trips; // will be Trip[]
  #routeDirectionsByStopId = new Map();
  #routeDirectionsByKey = new Map(); // key is `${routeId}-${directionId}`

  constructor({ routes, trips, stopTimes, stops, calendarDates }) {
    this.#trips = trips;

    this.gtfsStatic = new GtfsStaticData({
      routes,
      trips,
      stopTimes,
      stops,
      calendarDates,
    });

    // Index entities by their ids
    // this.routesById = new Map(routes.map((route) => [route.id, route]));
    // this.tripsById = new Map(trips.map((trip) => [trip.id, trip]));
    // this.stopsById = new Map(stops.map((stop) => [stop.id, stop]));
    // this.calendarDatesByDate = new Map(calendarDates.map((date) => [date.date.date, date]));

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

    this.tripDefinitionsByTripId = this.buildTripDefinitionsByTripId();

    Object.freeze(this);
  }

  getRoutesForStop(stopId) {
    const routeIds = this.routeIdsByStopId.get(stopId) || new Set();
    return Array.from(routeIds).map((routeId) => this.gtfsStatic.lookupRouteById(routeId));
  }

  getStop(stopId) {
    return this.gtfsStatic.lookupStopById(stopId);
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
    const calendarDate = this.gtfsStatic.lookupCalendarDateByDate(date);

    const stopTimes = this.stopTimesByStopId.get(stopId) || [];
    // const now = new Date();
    // const nowMs = msSinceMidnight(now.getHours(), now.getMinutes(), now.getSeconds());
    const untilMs = timeMs + windowMs;

    return stopTimes
      .filter(st => { // filter for trips being serviced on this date
        const trip = this.gtfsStatic.lookupTripById(st.tripId);
        return trip.serviceId === calendarDate.serviceId;
      })
      .filter(st => { // filter for stop times within the time window
        const stMs = st.departureTime.toMilliseconds();
        return stMs > timeMs && stMs <= untilMs;
      })
      .map(st => {
        const trip = this.gtfsStatic.lookupTripById(st.tripId);
        const route = this.gtfsStatic.lookupRouteById(trip.routeId);

        return {
          stopTime: st,
          trip: trip,
          route: route,
        }
      });
  }

  get debug() {
    return {
      // routesById: this.routesById,
      // tripsById: this.tripsById,
      // stopsById: this.stopsById,
      stopTimesByTripId: this.stopTimesByTripId,
      stopTimesByStopId: this.stopTimesByStopId,
      tripIdsByRouteId: this.tripIdsByRouteId,
      stopIdsByRouteId: this.stopIdsByRouteId,
      routeIdsByStopId: this.routeIdsByStopId,
      tripIdsByServiceId: this.tripIdsByServiceId,
      tripDefinitionsBySignature: this.#tripDefinitionsBySignature,
      trips: this.#trips,
      routeDirectionsByKey: this.#routeDirectionsByKey,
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

  /**
   * Build a collection of schedules from trips
   * @param {Trip[]} trips 
   * @returns {Schedule[]} - An array of Schedule objects
   */
  buildSchedules(trips) {
    // Order trips by route, direction, service
    trips.sort((a, b) => {
      // use scheuleKey to compare
      const keyA = Schedule.scheduleKey(a.routeId, a.directionId, a.serviceId);
      const keyB = Schedule.scheduleKey(b.routeId, b.directionId, b.serviceId);
      if (keyA < keyB) return -1;
      if (keyA > keyB) return 1;
      return 0;
    });

    // iterate through trips.  
    // Collect trips with the same scheduleKey(). 
    // When the next trip has a different key, create a Schedule object, injecting the trips collected for that key
    const scheduleMap = new Map();
    let currentKey = null;
    let currentTrips = [];

    for (const trip of trips) {
      const key = Schedule.scheduleKey(trip.routeId, trip.directionId, trip.serviceId);

      if (key !== currentKey) {
        if (currentKey !== null) {
          const sampleTrip = currentTrips[0];
          const route = this.gtfsStatic.lookupRouteById(sampleTrip.routeId);
          const routeDirectionKey = RouteDirection.key(route, sampleTrip);

          if (!this.#routeDirectionsByKey.has(routeDirectionKey)) {
            this.#routeDirectionsByKey.set(
              routeDirectionKey,
              new RouteDirection(route, sampleTrip.directionId, sampleTrip.headsign)
            );
          }
          const routeDirection = this.#routeDirectionsByKey.get(routeDirectionKey);

          // Create a new schedule for the previous key
          const schedule = new Schedule(
            routeDirection,
            sampleTrip.serviceId,
            currentTrips
          );
          scheduleMap.set(currentKey, schedule);
        }

        // Reset for the new key
        currentKey = key;
        currentTrips = [trip];
      } else {
        currentTrips.push(trip);
      }
    }

    return [...scheduleMap.values()];
  }

  /**
   * Gets all schedules
   */
  get schedules() {
    if (!this.#schedules) {
      this.#schedules = this.buildSchedules(this.#trips);
    }
    return this.#schedules;
  }

  /**
   * Maps stop times by trip to trip definitions
   */
  buildTripDefinitionsByTripId() {
    const tripDefinitionsByTripId = new Map();

    for (const [tripId, stopTimes] of this.stopTimesByTripId) {
      const signature = TripDefinition.signatureForStopTimes(stopTimes);

      if (!this.#tripDefinitionsBySignature.has(signature)) {
        const tripDefinition = TripDefinition.fromStopTimes(stopTimes);
        this.#tripDefinitionsBySignature.set(signature, tripDefinition);
      }

      const tripDefinition = this.#tripDefinitionsBySignature.get(signature);
      tripDefinitionsByTripId.set(tripId, tripDefinition);
    }

    return tripDefinitionsByTripId;
  }

  lookupTripDefinitionByTripId(tripId) {
    return this.tripDefinitionsByTripId.get(tripId);
  }

  /**
   * Gets a distinct list of Schedule objects (unique by route, direction) by Stop id
   * (we ignore Schedule.serviceId because we want to find the routes serving a stop across all scheduled service)
   */
  getRouteDirectionsByStopId(stopId) {
    if (this.#routeDirectionsByStopId.has(stopId)) {
      return this.#routeDirectionsByStopId.get(stopId);
    }

    const routeDirections = new Set();

    for (const schedule of this.schedules) {
      // schedules have many trips!
      const tripDefinitions = schedule.trips.map((t) => this.lookupTripDefinitionByTripId(t.id));

      if (tripDefinitions.some((td) => td.includesStopId(stopId))) 
        routeDirections.add(schedule.routeDirection);
    }

    const rdArray = [...routeDirections];

    this.#routeDirectionsByStopId.set(stopId, rdArray);

    return rdArray;
  }

  /**
   * Gets all schedules for a given stop ID
   * @param {string} stopId 
   * @returns {Schedule[]} Array of schedules
   */
  getSchedulesByStopId(stopId) {
    // TODO: cache this
    const schedules = this.schedules.filter((schedule) => {
      const tripDefinitions = schedule.trips.map((t) => this.lookupTripDefinitionByTripId(t.id));

      return tripDefinitions.some((td) => td.includesStopId(stopId));
    });

    return schedules;
  }

  /**
   * Get upcoming scheduled arrivals for a stop
   * @param {string} stopId 
   * @param {Date} datetime - date and time to check from
   * @param {number} windowMs - time window in milliseconds
   * @returns {Map<RouteDirection, ScheduledArrival[]>} - Map of RouteDirection to array of ScheduledArrivals
   */
  getUpcomingArrivalsForStopByRouteDirection(stopId, datetime, windowMs = 2 * 60 * 60 * 1000) {
    const serviceType = this.lookupServiceByDate(datetime);

    const schedules = this
      .getSchedulesByStopId(stopId)
      .filter((schedule) => schedule.serviceId === serviceType);

    // now we need to two things.  For each schedule we need to load the trip definition
    // and filter for only those trips whose definition starts at or before the datetime and ends after the window.
    // This should be in a map keyed by RouteDirection
    const arrivalsByRouteDirection = new Map();

    const fromMs = msSinceMidnight(
      datetime.getHours(),
      datetime.getMinutes(),
      datetime.getSeconds()
    );
    const untilMs = fromMs + windowMs;

    for (const schedule of schedules) {
      const routeDirection = schedule.routeDirection;
      const arrivals = schedule.trips.reduce((acc, t) => {

        const tripDefinition = this.lookupTripDefinitionByTripId(t.id);

        const tripStartMs = tripDefinition.startTime.toMilliseconds();
        const tripEndMs = tripDefinition.endTime.toMilliseconds();
        
        if (tripEndMs >= fromMs && tripStartMs <= untilMs) {
          const scheduledArrival = tripDefinition.scheduledArrivals.find((sa) => sa.stopId === stopId);
          acc.push(scheduledArrival);
        }
        
        return acc;
      }, []);

      // This assumes that there will only be one schedule per routeDirection per service type
      // That's not a guarantee (24/7 service with a search window that spans midnight)
      // But it's unlikely to be a problem for now
      arrivalsByRouteDirection.set(routeDirection, arrivals);
    }

    return arrivalsByRouteDirection;
  }

  /**
   * Looks up the service ID for a given date
   * @param {Date} date 
   * @returns {ServiceType} service type
   */
  lookupServiceByDate(date) {
    // convert the date to a YYYYMMDD string
    const yyyy = date.getFullYear().toString().padStart(4, '0');
    const mm = (date.getMonth() + 1).toString().padStart(2, '0');
    const dd = date.getDate().toString().padStart(2, '0');
    const dateKey = `${yyyy}${mm}${dd}`;

    const calendarDate = this.gtfsStatic.lookupCalendarDateByDate(dateKey);
    return calendarDate ? calendarDate.serviceId : null;
  }
}

export { Engine };