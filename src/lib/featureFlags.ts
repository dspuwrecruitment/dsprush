// Toggle to re-enable new candidate comments later. This only blocks new
// submissions — existing comments, the SVP Comments tab, and the export are
// never affected by this flag.
export const COMMENTS_ENABLED = false

// Comments written from the showcase go into the real comments table, marked with
// this prefix so the test SVP Comments tab can show only those.
export const SHOWCASE_COMMENT_TAG = '[showcase] '

// Temporary: show candidate names as "Anonymous Applicant" on the real SVP Comments
// tab. Display only; the stored data and the CSV/Sheets export keep the true names.
// Set to false to show names again.
export const ANONYMIZE_COMMENT_NAMES = true
