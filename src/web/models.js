const TIMELINESS = {
    EARLY: {
      label: 'Early',
      className: 'timeliness-early',
    },
    ON_TIME: {
      label: 'On time',
      className: 'timeliness-on-time',
    },
    LATE: {
      label: 'Late',
      className: 'timeliness-late',
    },
    UNKNOWN: {
      label: 'Unknown',
      className: 'timeliness-unknown'
    }
};

/**
 * This is a view model representing the arrival of a bus at a stop.  It includes both the 
 * planned and anticipated arrival times, as well as any delay.  If realtime data is not
 * available, the anticipated arrival time and delay may be null.
 * 
 * The model also provides presentation-oriented getters to format the arrival times as strings.
 */
class Arrival {
  tripId;                 // string
  stopId;                 // string
  plannedArrivalTime;     // Date
  anticipatedArrivalTime; // Date | null
  delayInSeconds;         // number | null
  #hasRealtimeData;       // boolean

  constructor(plannedTripStop, arrivalUpdate) {
    this.tripId = plannedTripStop.tripId;
    this.stopId = plannedTripStop.stopId;

    this.plannedArrivalTime = this.#dateFromMsSinceMidnight(plannedTripStop.plannedArrivalTime.toMilliseconds());

    this.#hasRealtimeData = arrivalUpdate != null;
    if (this.#hasRealtimeData) {
      this.anticipatedArrivalTime = arrivalUpdate.arrivalTime;
      this.delayInSeconds = arrivalUpdate.arrivalDelay;
    }
  }

  /**
   * Get a label for the arrival time, either the planned or anticipated time.
   * @returns {string}
   */
  get arrivalTimeLabel() {
    const arrivalTime = this.#hasRealtimeData ? this.anticipatedArrivalTime : this.plannedArrivalTime;
    const now = new Date();
    const diffMs = arrivalTime - now;
    const diffMinutes = Math.round(diffMs / 60000);

    let out = "";
    if (diffMinutes <= 1) {
      out = "Arriving now";
    } else {
      out = `${this.formatTime12Hour(arrivalTime)} (${diffMinutes} min)`;
    }

    return out;
  }

  /**
   * Get a label for the timeliness of the arrival (early, on time, late, unknown)
   * @returns {string}
   */
  get timelinessLabel() {
    const t = this.#timeliness;

    if (t == TIMELINESS.EARLY || t == TIMELINESS.LATE) {
      return `${t.label} (${Math.abs(this.delayInSeconds / 60)} min)`;
    }
    
    return t.label;
  }

  get timelinessClass() {
    return this.#timeliness.className;
  }

  get #timeliness() {
    if (!this.#hasRealtimeData) return TIMELINESS.UNKNOWN;
    if (this.delayInSeconds < 0) return TIMELINESS.EARLY;
    if (this.delayInSeconds === 0) return TIMELINESS.ON_TIME;
    if (this.delayInSeconds <= 300) return TIMELINESS.LATE;
    return TIMELINESS.UNKNOWN;
  }

  /**
   * Convert milliseconds since midnight to a native Date object for today
   * @param {number} msSinceMidnight - milliseconds since midnight
   * @returns {Date}
   */
  #dateFromMsSinceMidnight(msSinceMidnight) {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    date.setHours(0, 0, 0, 0); // ensure we start at midnight
    date.setTime(date.getTime() + msSinceMidnight);

    return date;
  }

  /**
   * Convert seconds since the Unix epoch to a native JS Date
   * @param {number} secondsSinceEpoch - seconds since 1970-01-01T00:00:00Z
   * @returns {Date}
   */
  // TODO: use this elsewhere!
  #dateFromSecondsSinceEpoch(secondsSinceEpoch) {
    return new Date(secondsSinceEpoch * 1000);
  }

  /**
   * Format a Date object as 12-hour time (HH:MMam/pm)
   * @param {Date} date
   * @returns {string} e.g., "2:05p"
   */
  formatTime12Hour(date) {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'p' : 'a';

    hours = hours % 12;
    if (hours === 0) hours = 12; // midnight or noon

    const minutesStr = minutes.toString().padStart(2, '0');
    return `${hours}:${minutesStr}${ampm}`;
  }
}


export { Arrival };