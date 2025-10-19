import { extractGtfsZip, parseStopData, parseTripData, parseStopTimeData, parseRouteData, parseCalendarDateData } from '../lib/gtfs/static.js';
import { fetchGtfsZip } from './data_source.js';
import { retrieveFromCache, storeInCache } from './cache.js';
import { Engine } from '../lib/engine.js';
// import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import { DirectionalRoute, ScheduledStop } from './models.js';

/**
 * Fetch stops.txt, trips.txt, stop_times.txt, routes.txt
 * @return {Promise<{stops: Stop[], trips: Trip[], stopTimes: StopTime[], routes: Route[]}>}
 */
async function fetchStaticGtfsFiles() {
  const cached = await retrieveFromCache();
  if (cached) {
    console.log("Cache hit: Using cached GTFS files");
    return cached;
  }

  console.log("Cache miss: Fetching and caching GTFS files");
  const zipData = await fetchGtfsZip("http://connect.ridetherapid.org/InfoPoint/gtfs-zip.ashx");
  const file_contents = await extractGtfsZip(zipData);

  console.log("Caching GTFS files");
  await storeInCache(file_contents);

  return file_contents;
}

class Rapid {
  #engine;

  /*
    Start the Rapid engine by fetching and parsing the GTFS data

    @returns void
  */
  async start() {
    const file_contents = await fetchStaticGtfsFiles();

    const stops = parseStopData(file_contents['stops.txt']);
    const trips = parseTripData(file_contents['trips.txt']);
    const stopTimes = parseStopTimeData(file_contents['stop_times.txt']);
    const routes = parseRouteData(file_contents['routes.txt']);
    const calendarDates = parseCalendarDateData(file_contents['calendar_dates.txt']);

    this.#engine = new Engine({ routes, trips, stopTimes, stops, calendarDates });
  }

  getRoutesForStop(stopId) {
    return this.#engine.getRoutesForStop(stopId);
  }

  getStop(stopId) {
    return this.#engine.getStop(stopId);
  }

  getRouteDirectionsForStop(stopId) {
    return this.#engine.getRouteDirectionsByStopId(stopId);
  }

  getUpcomingTripsForStop(stopId) {
    // I should move this logic into a presentation service, but for now it's ok here
    const upcomingStopTimesData = this.#engine.getUpcomingStopTimesForStop(stopId, "20251017", 36000000, 2 * 60 * 60 * 1000); // 2 hour window

    let directionalRouteLookup = new Map();
    let grouped = new Map();

    upcomingStopTimesData
      .sort((a, b) => a.stopTime.departureTime.toMilliseconds() - b.stopTime.departureTime.toMilliseconds())
      .forEach(stopTimeData => {

        // This could potentionally be something that the Rapid class holds so that we
        // only have to compute/create once!
        const directionalRouteKey = `${stopTimeData.route.id}-${stopTimeData.trip.directionId}`;
        // const directionalRouteKey = { 
        //   routeId: stopTimeData.route.id,
        //   direction: stopTimeData.trip.directionId
        // };

        if (!directionalRouteLookup.has(directionalRouteKey)) {
          const directionalRoute = new DirectionalRoute(
            stopTimeData.route, 
            stopTimeData.trip
          );
          directionalRouteLookup.set(directionalRouteKey, directionalRoute);
        }

        const directionalRoute = directionalRouteLookup.get(directionalRouteKey);

        if (!grouped.has(directionalRoute)) {
          grouped.set(directionalRoute, []);
        }

        const scheduledStop = new ScheduledStop(
          stopTimeData.stopTime,
          stopTimeData.trip
        );

        grouped.get(directionalRoute).push(scheduledStop);
      });

    return grouped;
  }

  // for debugging
  get engine() {
    return this.#engine;
  }
}

export { Rapid };