// const URL = "http://connect.ridetherapid.org/InfoPoint/gtfs-zip.ashx";
const STATIC_GTFS_URL = "http://localhost:8080/data.zip"
const REALTIME_GTFS_TRIP_UPDATES_URL = "https://connect.ridetherapid.org/infopoint/GTFS-Realtime.ashx?Type=TripUpdate";

/**
 * Fetch the GTFS ZIP
 * @returns {Promise<ArrayBuffer>}
 */
async function fetchStaticGtfsZip() {
  const resp = await fetch(STATIC_GTFS_URL);
  if (!resp.ok) throw new Error(`Failed to fetch ${STATIC_GTFS_URL}: ${resp.status}`);
  const buffer = await resp.arrayBuffer();

  return buffer;
}

/**
 * Fetch realtime GTFS trip update protobuf
 * @returns {Promise<ArrayBuffer>}
 */
async function fetchRtGtfsTripUpdatePb() {
  const resp = await fetch(REALTIME_GTFS_TRIP_UPDATES_URL);
  if (!resp.ok) console.log(`Failed to fetch ${REALTIME_GTFS_TRIP_UPDATES_URL}: ${resp.status}`);
  const buffer = await resp.arrayBuffer();

  return buffer;
}

export { fetchStaticGtfsZip, fetchRtGtfsTripUpdatePb };