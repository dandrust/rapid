import JSZip from 'jszip';
import Papa from 'papaparse';

import { Trip, StopTime, Route, Stop, CalendarDate } from '../models/gtfs.js';

/**
 * Extracts stops.txt, trips.txt, stop_times.txt, and routes.txt from a static GTFS ZIP file
 *
 * @param {ArrayBuffer} buffer - The GTFS ZIP file as an ArrayBuffer.
 * @returns {Promise<{
 *                      stops.txt: string, 
 *                      trips.txt: string, 
 *                      stopTimes.txt: string, 
 *                      routes.txt: string,
 *                      calendar_dates.txt: string
 *                    }> 
 *          } An object containing file content (CSV strings).
 */
async function extractGtfsZip(buffer) {
  const zip = await JSZip.loadAsync(buffer);

  const getFileContent = async (filename) => {
    const file = zip.files[filename];
    if (!file) throw new Error(`${filename} not found in ZIP`);
    return file.async('string');
  };

  return {
    'stops.txt': await getFileContent('stops.txt'),
    'trips.txt': await getFileContent('trips.txt'),
    'stop_times.txt': await getFileContent('stop_times.txt'),
    'routes.txt': await getFileContent('routes.txt'),
    'calendar_dates.txt': await getFileContent('calendar_dates.txt')
  };
}

/**
 * Extracts and parses a static GTFS ZIP file into arrays of Stops, Trips, StopTimes, and Routes.
 *
 * @param {ArrayBuffer} buffer - The GTFS ZIP file as an ArrayBuffer.
 * @returns {Promise<{
 *                      stops: Stop[], 
 *                      trips: Trip[], 
 *                      stopTimes: StopTime[], 
 *                      routes: Route[],
 *                      calendarDates: CalendarDate[]
 *                    }> 
 *          } An object containing arrays of GTFS entities.
 */
async function extractAndParseGtfsZip(buffer) {
  const zipContents = await extractGtfsZip(buffer);

  const stops = parseStopData(zipContents['stops.txt']);
  const trips = parseTripData(zipContents['trips.txt']);
  const stopTimes = parseStopTimeData(zipContents['stop_times.txt']);
  const routes = parseRouteData(zipContents['routes.txt']);
  const calendarDates = parseCalendarDateData(zipContents['calendar_dates.txt']);

  return { stops, trips, stopTimes, routes, calendarDates };
}

/*
  Parses a CSV string from GTFS stops.txt, returning an array of Stop objects

  @param {string} data - The CSV data as a string.
  @returns {Stop[]} An array of Stop objects.
*/
function parseStopData(data) {
  const rawStops = parseCsvString(data);

  return rawStops.map((raw) => (
    new Stop({
      id: raw.stop_id,
      name: raw.stop_name.replace(/\s*\((NB|SB|EB|WB)\)\s*$/i, '').trim()
    })
  ));
}

/*
  Parses a CSV string from GTFS trips.txt, returning an array of Trip objects

  @param {string} data - The CSV data as a string.
  @returns {Trip[]} An array of Trip objects.
*/
function parseTripData(data) {
  const rawTrips = parseCsvString(data);

  return rawTrips.map((raw) => (
    new Trip({
      id: raw.trip_id,
      routeId: raw.route_id,
      serviceId: raw.service_id,
      headsign: raw.trip_headsign,
      blockId: raw.block_id,
      directionId: raw.direction_id,
    })
  ));
}

/*
  Parses a CSV string from GTFS stop_times.txt, returning an array of StopTime objects

  @param {string} data - The CSV data as a string.
  @returns {StopTime[]} An array of StopTime objects.
*/
function parseStopTimeData(data) {
  const rawStopTimes = parseCsvString(data);

  return rawStopTimes.map((raw) => (
    new StopTime({
      tripId: raw.trip_id,
      arrivalTime: raw.arrival_time,
      departureTime: raw.departure_time,
      stopId: raw.stop_id,
      stopSequence: raw.stop_sequence
    })
  ));
}

/*
  Parses a CSV string from GTFS routes.txt, returning an array of Route objects

  @param {string} data - The CSV data as a string.
  @returns {Route[]} An array of Route objects.
*/
function parseRouteData(data) {
  const rawRoutes = parseCsvString(data);

  return rawRoutes.map((raw) => (
    new Route({
      id: raw.route_id,
      shortName: raw.route_short_name,
      longName: raw.route_long_name,
      color: raw.route_color,
      sortOrder: raw.route_sort_order,
    })
  ));
}

/**
 * Parses a CSV string into an array of CalendarDate objects
 * @param {string} content - The CSV content as a string.
 * @returns {CalendarDate[]} An array of CalendarDate objects.
 */
function parseCalendarDateData(data) {
  const rawCalendarDates = parseCsvString(data);

  return rawCalendarDates
  .filter(raw => raw.exception_type == '1') // only include added service dates
  .map((raw) => (
    new CalendarDate({
      serviceId: raw.service_id,
      date: raw.date
    })
  ));
}

/*
  Parses a CSV string into an array of objects

  @param {string} content - The CSV content as a string.
  @returns {Object[]} An array of objects representing the CSV rows.
*/
function parseCsvString(content) {
  const { data } = Papa.parse (content, {
    header: true,
    skipEmptyLines: true,
  });

  return data;
}

export { 
  extractGtfsZip, 
  extractAndParseGtfsZip, 
  parseStopData, 
  parseTripData, 
  parseStopTimeData, 
  parseRouteData,
  parseCalendarDateData
};