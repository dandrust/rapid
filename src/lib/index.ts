import type { Trip, Route, RouteId, TripId, StopTime, StopId, Stop } from "./types.ts";

export const build = (routes: Route[], trips: Trip[], stopTimes: StopTime[], stops: Stop[]) => {
    // Index entities by their ids
    const routesById = new Map<RouteId, Route>(routes.map(route => [route.id, route]));
    const tripsById = new Map<TripId, Trip>(trips.map(trip => [trip.id, trip]));
    const stopsById = new Map<StopId, Stop>(stops.map(stop => [stop.id, stop]));

    // Index other stuff
    const tripIdsByRoute = indexTripsByRoute(trips);
    const { byTrip: stopTimesByTrip, byStop: stopTimesByStop } = indexStopTimes(stopTimes);

    return {
        routesById,
        tripsById,
        stopsById,
        tripIdsByRoute,
        stopTimesByTrip,
        stopTimesByStop,
        stopsByRoute: indexStopsByRoute(tripIdsByRoute, stopTimesByTrip),
        routesByStop: indexRoutesByStop(tripIdsByRoute, stopTimesByTrip)
    };
}

const indexTripsByRoute = (trips: Trip[]): Map<RouteId, TripId[]> => {
    const insertTripIntoMapByRouteId = (map: Map<RouteId, TripId[]>, trip: Trip): Map<RouteId, TripId[]> => {
        if (!map.has(trip.routeId)) {
            map.set(trip.routeId, []);
        }

        map.get(trip.routeId)!.push(trip.id);

        return map;
    };

    return trips.reduce(insertTripIntoMapByRouteId, new Map<RouteId, TripId[]>());
}

const indexStopTimes = (stopTimes: StopTime[]): { byTrip: Map<TripId, StopTime[]>, byStop: Map<StopId, StopTime[]> } => {
    const insertStopTimeIntoMapByTripId = (map: Map<TripId, StopTime[]>, stopTime: StopTime): Map<TripId, StopTime[]> => {
        if (!map.has(stopTime.tripId)) {
            map.set(stopTime.tripId, []);
        }

        map.get(stopTime.tripId)!.push(stopTime);

        return map;
    };

    const insertStopTimeIntoMapByStopId = (map: Map<StopId, StopTime[]>, stopTime: StopTime): Map<StopId, StopTime[]> => {
        if (!map.has(stopTime.stopId)) {
            map.set(stopTime.stopId, []);
        }

        map.get(stopTime.stopId)!.push(stopTime);

        return map;
    }

    return {
        byTrip: stopTimes.reduce(insertStopTimeIntoMapByTripId, new Map<TripId, StopTime[]>()),
        byStop: stopTimes.reduce(insertStopTimeIntoMapByStopId, new Map<StopId, StopTime[]>())
    };
}

const indexStopsByRoute = (
    tripsByRoute: Map<RouteId, TripId[]>,
    stopTimesByTrip: Map<TripId, StopTime[]>
): Map<RouteId, Set<StopId>> => {
    const routeStopsMap = new Map<RouteId, Set<StopId>>();

    tripsByRoute.forEach((trips, routeId) => {
        const stopIds = new Set<StopId>();

        trips.forEach(tripId => {
            const stopTimes = stopTimesByTrip.get(tripId) || [];
            stopTimes.forEach(stopTime => {
                stopIds.add(stopTime.stopId);
            });
        });

        routeStopsMap.set(routeId, stopIds);
    });

    return routeStopsMap;
}

const indexRoutesByStop = (
    tripsByRoute: Map<RouteId, TripId[]>,
    stopTimesByTrip: Map<TripId, StopTime[]>
): Map<StopId, Set<RouteId>> => {
    const stopRoutesMap = new Map<StopId, Set<RouteId>>();

    tripsByRoute.forEach((trips, routeId) => {
        trips.forEach(tripId => {
            const stopTimes = stopTimesByTrip.get(tripId) || [];
            
            stopTimes.forEach(stopTime => {
                if (!stopRoutesMap.has(stopTime.stopId)) {
                    stopRoutesMap.set(stopTime.stopId, new Set<RouteId>());
                }
                stopRoutesMap.get(stopTime.stopId)!.add(routeId);
            });
        });
    });

    return stopRoutesMap;
}