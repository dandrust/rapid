import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import fetch from "node-fetch";

(async () => {
  try {
    const response = await fetch("https://connect.ridetherapid.org/infopoint/GTFS-Realtime.ashx?Type=TripUpdate");
    if (!response.ok) {
      const error = new Error(`${response.url}: ${response.status} ${response.statusText}`);
      error.response = response;
      throw error;
      process.exit(1);
    }
    const buffer = await response.arrayBuffer();
    const feed = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(
      new Uint8Array(buffer)
    );
    // feed.entity.forEach((entity) => {
    //   if (entity.tripUpdate) {
    //     console.log(entity.tripUpdate);
    //   }
    // });

    console.log(feed.entity[0].tripUpdate.stopTimeUpdate[0]);
  }
  catch (error) {
    console.log(error);
    process.exit(1);
  }
})();