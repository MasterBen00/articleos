import { after } from "next/server";
import { processDueJobs } from "./worker";

export function scheduleJobDrain(limit = 2) {
  // `after()` throws synchronously if called outside a request scope (e.g. a
  // script or test). The drain is best-effort — cron and later requests keep
  // draining due jobs — so never let scheduling it break the caller.
  try {
    after(async () => {
      try {
        await processDueJobs(limit);
      } catch {
        // best-effort; cron and later requests will continue draining due jobs
      }
    });
  } catch {
    // not in a request scope; skip the immediate drain
  }
}
