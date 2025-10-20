import { Timeliness } from "../lib/models/support";

const TIMELINESS_LOOKUP = {
    [Timeliness.EARLY]: {
      label: 'Early',
      className: 'timeliness-early',
    },
    [Timeliness.ON_TIME]: {
      label: 'On time',
      className: 'timeliness-on-time',
    },
    [Timeliness.LATE]: {
      label: 'Late',
      className: 'timeliness-late',
    },
    [Timeliness.UNKNOWN]: {
      label: 'Unknown',
      className: 'timeliness-unknown'
    }
};

class ArrivalPresentation {
  hasRealtimeData = false;

  constructor(arrival, realtimeDataAvailable = false) {
    this.arrival = arrival;

    this.hasRealtimeData = realtimeDataAvailable;

    Object.freeze(this);
  }

  /**
   * Get a label for the arrival time, either the planned or anticipated time.
   * @returns {string}
   */
  get arrivalTimeLabel() {
    const arrivalTime = this.hasRealtimeData ? this.arrival.anticipatedArrivalTime : this.arrival.plannedArrivalTime;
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
    const label = TIMELINESS_LOOKUP[this.arrival.timeliness].label;

    switch (this.arrival.timeliness) {
      case Timeliness.EARLY:
      case Timeliness.LATE:
        return `${label} (${Math.abs(this.arrival.delayInSeconds / 60)} min)`;
    }

    return label;
  }

  get timelinessClass() {
    return TIMELINESS_LOOKUP[this.arrival.timeliness].className;
  }

  get plannedArrivalTime() {
    return this.arrival.plannedArrivalTime;
  }

  get anticipatedArrivalTime() {
    return this.hasRealtimeData ? this.arrival.anticipatedArrivalTime : null;
  }

  get delayInSeconds() {
    return this.hasRealtimeData ? this.arrival.delayInSeconds : null;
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


export { ArrivalPresentation };