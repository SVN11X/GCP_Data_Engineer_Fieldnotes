# 0017. Correct wrong imported keys in the review overlay

- Status: accepted
- Date: 2026-12-22
- Proposed by: the AI tool, after checking seven doubtful keys against Google Cloud docs
- Accepted by: owner, in chat on 2026-12-22 ("research whether they are right, and change them if they are incorrect")

## Context

Seven imported questions had a marked answer that current Google Cloud docs seemed to dispute. `content/imported.json` must stay byte for byte, and imported source keys must stay distinct from reviewed answers.

## Decision

1. An entry of `content/imported-review.json` may hold `reviewedAnswer` and `evidence`, a list of official links. The site shows the reviewed answer and the original source key side by side.
2. A key changes only when the docs contradict it and another option fits. The result of the checks:

| Question | Key | Result | Reason in the docs |
|---|---|---|---|
| `imp-342` | C | changed to D | [TRANSFORM](https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create) cannot contain aggregation functions, other analytic functions or subqueries |
| `imp-328` | A | changed to B | The Cloud Storage transfer and its load are [free](https://cloud.google.com/bigquery/pricing), while a query over an [external table](https://docs.cloud.google.com/bigquery/docs/external-tables) is billed |
| `imp-270` | D | changed to B | The question asks for retries, and only an Airflow option sets them. Airflow sends the [failure email](https://docs.cloud.google.com/composer/docs/composer-2/write-dags) when no retries are left, as its [source code](https://airflow.apache.org/docs/apache-airflow/2.10.5/_modules/airflow/models/taskinstance.html) shows |
| `imp-340` | C | kept | A [replica](https://docs.cloud.google.com/bigquery/docs/data-replication) stays readable in an outage but cannot be promoted. The other options are worse |
| `imp-295` | B | kept | The [worker service account](https://docs.cloud.google.com/dataflow/docs/concepts/access-control) needs the role. The [Dataflow service account](https://docs.cloud.google.com/dataflow/docs/guides/specifying-networks) in option A needs it too |
| `imp-264` | D | kept | [Assignments](https://docs.cloud.google.com/bigquery/docs/reservations-assignments) are made on a project, folder or organization. A service account only narrows one |
| `imp-256` | C | archived (decision 0018) | No option works. Functions [cannot reach](https://docs.cloud.google.com/composer/docs/composer-2/triggering-with-gcf) the web server of a private IP environment |

## Alternatives considered

- Editing `content/imported.json`. Rejected because it breaks the preservation check and hides what the source said.
- Marking a new answer for `imp-256`. Rejected because no option is supported by the docs.

## Consequences

Easier: a learner sees the supported answer and why the source differs. Harder: a change to a reviewed answer also needs its study note in both languages, which the build checks. Review labels and scoring do not change, so these questions stay unscored. To undo one, remove its `reviewedAnswer` and `evidence` and restore its note.
