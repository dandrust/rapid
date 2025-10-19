import fs from 'fs';
import { extractAndParseGtfsZip } from '../lib/static/gtfs.js';

import { Engine } from '../lib/engine.js';

const zipPath = '/Users/dandrust/src/rapid/local/data.zip';
const zipData = fs.readFileSync(zipPath);

const { routes, trips, stopTimes, stops } = await extractAndParseGtfsZip(zipData);

const engine = new Engine({ routes, trips, stopTimes, stops });

console.log('routes for stop 1012');
console.log(engine.getRoutesForStop('1012'));

console.log('routes for stop 2741');
console.log(engine.getRoutesForStop('2741'));
