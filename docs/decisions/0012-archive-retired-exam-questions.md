# 0012. Archive retired legacy exam questions by default and fix lesson mapping

- Status: accepted
- Date: 2026-12-21
- Proposed by: the AI tool, after content and exam-guide alignment audit
- Accepted by: owner, in chat on 2026-12-21

## Context

An audit of all 349 imported questions in `content/imported.json` against the current 5-section Google Cloud Professional Data Engineer exam guide found:
1. A substring match on `rag` matched `storage` and `average`, assigning 46 Cloud Storage and Hadoop questions to the `embeddings` (RAG) lesson. In total, 119 of 349 imported questions shared zero service terms with their assigned lesson, and 34 of 52 lessons had zero imported questions.
2. Roughly 86 imported questions test removed or legacy exam topics (removed Flowlogistic and MJTelco case studies, Hadoop/HDFS/MapReduce/Pig/Hive, Stackdriver, Cloud Datalab, Cloud Dataprep/Trifacta, legacy TensorFlow neural-network tuning, Cloud Datastore, App Engine), even though only 11 were tagged `legacy`.
3. `imp-29` lost `<timestamp>` and `<sensorid>` during plain-text extraction, making options A and B look identical. Four near-duplicate pairs existed (`imp-35`/`imp-83`, `imp-166`/`imp-209`, `imp-211`/`imp-318`, `imp-258`/`imp-317`).

## Decision

1. **Preserve `content/imported.json` and the 25 images byte-for-byte:** Never modify or delete records in `content/imported.json`, keeping its SHA-256 preservation check intact.
2. **External review overlay (`content/imported-review.json`):** Store corrected lesson mappings (using word-boundary matching), exam-relevance tags (`current`, `renamed`, `retired`), modern service naming bridges (e.g., Stackdriver -> Cloud Monitoring, Datastore -> Firestore, Cloud DLP -> Sensitive Data Protection, Data Studio -> Looker Studio, Data Catalog -> Dataplex Universal Catalog), near-duplicate links, and clean display text for `imp-29` outside `content/imported.json`.
3. **Archive retired legacy items in the default practice view (explicit owner instruction on 2026-12-21):** By default, the Practice bank filters to current and renamed-equivalent exam questions so learners do not waste study time on removed case studies or deprecated services. An explicit `Archived legacy exam items` filter lets anyone inspect the archived items at any time.
4. **Preserve the 124-question timed pool:** Newly authored current-exam questions (covering BigQuery ML, Sensitive Data Protection, Cloud Composer, Cloud SQL, Looker, Dataplex, Analytics Hub, AlloyDB, BigQuery Editions and VPC Service Controls) are marked `timed: false` unless the owner expands the timed pool later.

## Alternatives considered

- Deleting the ~86 retired questions from `content/imported.json`. Rejected because keeping the raw archive byte-for-byte preserves audit traceability and makes the filter reversible.
- Showing all 86 retired questions mixed into default practice. Rejected by the owner because outdated topics confuse exam preparation.

## Consequences

Easier: every lesson links to genuinely relevant questions, learners practice current 2026 exam topics by default, and renamed services show their modern GCP names clearly. Harder: `scripts/build.mjs` and `scripts/validate.mjs` must validate `content/imported-review.json` alongside `content/imported.json`. To undo, remove the default `active` relevance filter in `src/scripts/app.js` and remove `content/imported-review.json`.
