import { extractGtfsZip, parseStopData, parseTripData, parseStopTimeData, parseRouteData, parseCalendarDateData } from '../lib/gtfs/static.js';
import { fetchStaticGtfsZip, fetchRtGtfsTripUpdatePb } from './data_sources.js';
import { retrieveFromCache, storeInCache } from './cache.js';
import { Engine } from '../lib/engine.js';
import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import { ArrivalPresentation } from './models.js';

/**
 * Fetch stops.txt, trips.txt, stop_times.txt, routes.txt
 * @return {Promise<{stops: Stop[], trips: Trip[], stopTimes: StopTime[], routes: Route[]}>}
 */
async function fetchStaticGtfsFiles() {
  const cached = await retrieveFromCache();
  if (cached) return cached;

  const zipData = await fetchStaticGtfsZip();
  const file_contents = await extractGtfsZip(zipData);

  await storeInCache(file_contents);

  return file_contents;
}

/**
 * Fetch realtime GTFS trip updates
 */
async function fetchRealtimeGtfsTripUpdatesFeed() {
  const buffer = await fetchRtGtfsTripUpdatePb()

  // TODO: Move this to /src/lib/realtime
  const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(
    new Uint8Array(buffer)
  );

  return feed;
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

    const rtTripUpdateFeed = await fetchRealtimeGtfsTripUpdatesFeed();
    console.log(rtTripUpdateFeed);

    this.#engine = new Engine({ routes, trips, stopTimes, stops, calendarDates, tripUpdateFeed: rtTripUpdateFeed });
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
    // const now = new Date();
    const now = new Date(2025, 9, 16, 8, 0, 0); // Oct 16, 2025 08:00:00 AM
    const twoHours = 2 * 60 * 60 * 1000;

    const arrivalsByRouteDirection = this.#engine.getUpcomingArrivalsForStopByRouteDirection(stopId, now, twoHours);

    for (const [routeDir, arrivals] of arrivalsByRouteDirection) {
      arrivalsByRouteDirection.set(routeDir, arrivals.map((a) => new ArrivalPresentation(a)));
    }

    return arrivalsByRouteDirection;
  }

  // for debugging
  get engine() {
    return this.#engine;
  }
}

export { Rapid };