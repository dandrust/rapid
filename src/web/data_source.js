// const URL = "http://connect.ridetherapid.org/InfoPoint/gtfs-zip.ashx";
const URL = "http://localhost:8080/data.zip"

/**
 * Fetch the GTFS ZIP
 * @param {string} url
 * @returns {Promise<ArrayBuffer>}
 */
async function fetchGtfsZip() {
  const resp = await fetch(URL);
  if (!resp.ok) throw new Error(`Failed to fetch ${URL}: ${resp.status}`);
  const arrayBuffer = await resp.arrayBuffer();

  return arrayBuffer;
}

export { fetchGtfsZip };