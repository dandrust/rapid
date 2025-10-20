// TODO: depedency direction is off here!
import { Schedule, TripDefinition, RouteDirection, Arrival } from "./models/core.js";
import { msSinceMidnight } from "./utils.js";
import { GtfsStaticData } from "./gtfs_static_data.js";
import { GtfsRealtimeData } from "./gtfs_realtime_data.js";

/**
 * The Engine class is responsible for transforming GTFS data and providing access to schedules, stops, and arrivals
 */
class Engine {
  #tripDefinitionsBySignature = new Map();
  #tripDefinitionsByTripId; // will be Map<string, TripDefinition[]>

  #schedules; // will be Schedule[]
  #routeDirectionsByStopId = new Map();
  #routeDirectionsByKey = new Map(); // key is `${routeId}-${directionId}`

  gtfsRealtime;

  constructor({ routes, trips, stopTimes, stops, calendarDates, tripUpdateFeed = null }) {
    this.gtfsStatic = new GtfsStaticData({ routes, trips, stopTimes, stops, calendarDates });
    this.refreshRealtimeFeed(tripUpdateFeed);

    Object.freeze(this);
  }

  refreshRealtimeFeed(tripUpdateFeed) {
    if (!tripUpdateFeed) return;

    // Hot swap the realtime feed
    this.gtfsRealtime = new GtfsRealtimeData({ tripUpdateFeed });
  }

  get realtimeAvailable() {
    return !!this.gtfsRealtime;
  }

  getStop(stopId) {
    return this.gtfsStatic.lookupStopById(stopId);
  }

  get debug() {
    return {
      tripDefinitionsBySignature: this.#tripDefinitionsBySignature,
      routeDirectionsByKey: this.#routeDirectionsByKey,
    };
  }

  /**
   * Build a collection of schedules from trips
   * @param {Trip[]} trips 
   * @returns {Schedule[]} - An array of Schedule objects
   */
  buildSchedules(trips) {
    // Order trips by route, direction, service - using scheduleKey to compare
    trips.sort((a, b) => {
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
      this.#schedules = this.buildSchedules(this.gtfsStatic.trips);
    }
    return this.#schedules;
  }

  /**
   * Maps stop times by trip to trip definitions
   */
  buildTripDefinitionsByTripId() {
    const tripDefinitionsByTripId = new Map();

    for (const [tripId, stopTimes] of this.gtfsStatic.stopTimesByTripId) {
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

  get tripDefinitionsByTripId() {
    if (!this.#tripDefinitionsByTripId) {
      this.#tripDefinitionsByTripId = this.buildTripDefinitionsByTripId();
    }
    return this.#tripDefinitionsByTripId;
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
   * @returns {Map<RouteDirection, PlannedStop[]>} - Map of RouteDirection to array of PlannedStops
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
          const plannedStop = tripDefinition.plannedStops.find((sa) => sa.stopId === stopId);
          
          if (plannedStop) {
            const arrival = new Arrival(
              new Date(datetime.getFullYear(), datetime.getMonth(), datetime.getDate()),
              t.id,
              plannedStop,
              null // TODO: lookup arrival update from realtime data
            )
            acc.push(arrival);
          }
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