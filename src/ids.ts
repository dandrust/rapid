import type { // issue is with this openeing brace
    StopId as StopIdType,
    TripId as TripIdType,
    RouteId as RouteIdType
} from "./types.js";

export const StopId = (id: string): StopIdType => {
                    return id as StopIdType;
}

export const TripId = (id: string): TripIdType => {
    return id as TripIdType;
}

export const RouteId = (id: string): RouteIdType => {
    return id as RouteIdType;
}

