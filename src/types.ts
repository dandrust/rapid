export interface ExternalStop {
  stop_id: string;
  stop_code: string;
  stop_name: string;
  stop_desc: string;
  stop_lat: string;      
  stop_lon: string;      
  zone_id: string;
  stop_url: string;
  location_type: string; 
  parent_station: string;
  wheelchair_boarding: string;
}

export interface ExternalTrip {
  route_id: string;
  service_id: string;
  trip_id: string;
  trip_headsign: string;
  direction_id: string;
  block_id: string;
  shape_id: string;
  wheelchair_accessible: string;
  bikes_allowed: string;
}

export interface ExternalStopTime {
  trip_id: string;
  arrival_time: string;
  departure_time: string;
  stop_id: string;
  stop_sequence: number;
  stop_headsign: string;
  pickup_type: number;
  drop_off_type: number;
  shape_dist_traveled: number;
  timepoint: number;
}

export interface ExternalRoute {
  route_id: string;
  agency_id: string;
  route_short_name: string;
  route_long_name: string;
  route_desc: string;
  route_type: string;
  route_url: string;
  route_color: string;
  route_text_color: string;
  route_sort_order: string;
}

type Brand<K, T> = K & { __brand: T };

export type StopId = Brand<string, "StopId">;
export type RouteId = Brand<string, "RouteId">;
export type ServiceId = Brand<string, "ServiceId">;
export type TripId = Brand<string, "TripId">;
export type BlockId = Brand<string, "BlockId">;
export type DirectionId = Brand<number, "DirectionId">;
export type GtfsTime = string; // "HH:MM:SS" format

export interface Stop {
  id: StopId;
  name: string;
}

export interface Trip {
  id: TripId;
  routeId: RouteId;
  serviceId: ServiceId;
  headsign: string;
  blockId: BlockId;
  directionId: DirectionId;
}

export interface StopTime {
  tripId: TripId;
  arrivalTime: GtfsTime;
  departureTime: GtfsTime;
  stopId: StopId;
  stopSequence: number;
}

export interface Route {
  id: RouteId;
  shortName: string;
  longName: string;
  color: string;
  sortOrder: number;
}