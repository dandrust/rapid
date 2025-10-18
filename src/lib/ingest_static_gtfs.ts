import JSZip from "jszip";
import Papa from "papaparse";

import type { Stop, ExternalStop } from "./types.js";
import type { Trip, ExternalTrip } from "./types.js";
import type { StopTime, ExternalStopTime } from "./types.js";
import type { ExternalRoute, Route } from "./types.js";

import { StopId, RouteId, TripId } from "./ids.js"; // whatever

import type { ServiceId, BlockId, DirectionId, GtfsTime } from "./types.js";

export async function parseGtfsZip(buffer: ArrayBuffer | Buffer) {

    const zip = await JSZip.loadAsync(buffer);
    
    const getFileContent = async (filename: string) => {
        const file = zip.files[filename];
        if (!file) throw new Error(`${filename} not found in ZIP`);
        return file.async("string");
    };

    const stops = extractStopData(await getFileContent("stops.txt"));
    const trips = extractTripData(await getFileContent("trips.txt"));
    const stopTimes = extractStopTimeData(await getFileContent("stop_times.txt"));
    const routes = extractRouteData(await getFileContent("routes.txt"));

    return { stops, trips, stopTimes, routes };
}

function extractStopData(data: string): Stop[] {
    const rawStops = parseCsvString<ExternalStop>(data);
    
    return rawStops.map(raw => ({
        id: StopId(raw.stop_id),
        name: raw.stop_name.replace(/\s*\((NB|SB|EB|WB)\)\s*$/i, '').trim()
    }));
}

function extractTripData(data: string): Trip[] {
    const rawTrips = parseCsvString<ExternalTrip>(data);
    
    return rawTrips.map(raw => ({
        id: TripId(raw.trip_id),
        routeId: RouteId(raw.route_id),
        serviceId: raw.service_id as ServiceId,
        headsign: raw.trip_headsign,
        blockId: raw.block_id as BlockId,
        directionId: Number(raw.direction_id) as DirectionId,
    }));
}

function extractStopTimeData(data: string): StopTime[] {
    const rawStopTimes = parseCsvString<ExternalStopTime>(data);

    return rawStopTimes.map(raw => ({
        tripId: TripId(raw.trip_id),
        arrivalTime: raw.arrival_time as GtfsTime,
        departureTime: raw.departure_time as GtfsTime,
        stopId: StopId(raw.stop_id),
        stopSequence: Number(raw.stop_sequence),
    }));
}

function extractRouteData(data: string): Route[] {
    const rawRoutes = parseCsvString<ExternalRoute>(data);

    return rawRoutes.map(raw => ({
        id: RouteId(raw.route_id),
        shortName: raw.route_short_name,
        longName: raw.route_long_name,
        color: raw.route_color,
        sortOrder: Number(raw.route_sort_order)
    }));
}

function parseCsvString<T>(content: string): T[] {
    const { data } = Papa.parse<T>(content, {
        header: true,
        skipEmptyLines: true
    });

    return data as T[];
};