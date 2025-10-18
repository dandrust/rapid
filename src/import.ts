import fs from "fs";
import { parseGtfsZip } from "./ingest_static_gtfs.js";

import { build } from "./index.js";
import { StopId } from "./ids.js"

const zipPath = "/Users/dandrust/src/rapid/local/data.zip";
const zipData = fs.readFileSync(zipPath);

const { routes, trips, stopTimes, stops } = await parseGtfsZip(zipData);

const { routesByStop } = build(routes, trips, stopTimes, stops);

console.log("routes for stop 1012")
console.log(routesByStop.get(StopId("1012")));

console.log("routes for stop 2741")
console.log(routesByStop.get(StopId("2741")));
