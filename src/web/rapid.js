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
    const now = new Date();
    const twoHours = 2 * 60 * 60 * 1000;

    return this.#engine.getUpcomingArrivalsForStopByRouteDirection(stopId, now, twoHours);
  }

  // for debugging
  get engine() {
    return this.#engine;
  }
}

export { Rapid };