# 0026. Fill a second mock exam and check the doubtful answers again

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, as optional work after decisions 0023 and 0024
- Accepted by: owner, in chat on 2026-12-24

## Context

After the first full mock exam only 11 reserved cases were left. In addition, 81 imported answers were doubtful, many of them only because nobody had opened the right page.

## Decision

1. Add 39 long cases, `lab-244` to `lab-282`, in English and Spanish. With 100 reserved cases, 22, 26, 20, 14 and 18 by domain, the first two full mock exams share no question. The timed pool goes from 174 to 213.
2. Read the 81 doubtful questions again and look for the exact text in the page itself. 36 are now confirmed, which gives 183 confirmed and 45 doubtful.
3. The Apache Beam and Apache Airflow documentation also counts as official evidence, because Dataflow and Managed Airflow run those projects.

The other 45 stay doubtful. In some of them more than one option can be defended, and in others the documentation does not settle the question or disagrees with the key. For example, the key of `imp-340` uses cross-region dataset replication for disaster recovery, and its page says that it is not intended for a total region outage.

## Alternatives considered

- Confirming the 45 because their keys are common on study sites. Rejected because those sites are not evidence.

## Consequences

Easier: 368 of 422 practice questions have a score. Harder: the cases and the checks were done by AI, and no certified engineer has reviewed them.
