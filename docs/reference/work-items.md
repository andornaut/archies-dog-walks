# Work items

`docs/work/` records requested scope and its outcome, separate from the current rules in [Design](../design/README.md).

Each tracked request has a file under `docs/work/<id>.md` with its scope and outcome. Its live
progress (implementation, blocks, verification and delivery evidence) stays in the
[Coordination Kit store](https://github.com/andornaut/coordination-kit/blob/main/docs/reference/store.md#work-records). The
[design index](../design/README.md) links each logical area. The [rules index](../work/index/rules.md)
lives in `docs/work/index/rules.md`. Other areas keep their tables in their design summaries.
Every work item appears in exactly one table for its `design` area.

| Front matter | Content                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `adw-` and a zero-padded sequence (`adw-0001`), allocated in order on `main`. An allocated ID never changes.                       |
| `title`      | A short imperative title.                                                                                                          |
| `status`     | `proposed` (until the user approves), `approved`, `done`, `declined` (the user declined), `cancelled` or `superseded`.             |
| `approved`   | A short approval reference, such as `user, 2026-11-18`; see the backfill forms below. A proposed item records the request instead. |
| `design`     | The design area in `docs/design/`.                                                                                                 |
| `owner`      | The registered role that owns the item, when the repository's role mappings do not make ownership clear.                           |
| `related`    | A list of related work IDs.                                                                                                        |
| `supersedes` | The ID of the item this one replaces; omitted otherwise.                                                                           |

Work files use Scope, Criteria, Decisions, References, Verification and Outcome. For new approved
implementation, write Verification before starting work. Name the checks, expected results and
evidence to retain. In Outcome, report what passed on the exact revision and any failed, skipped
or pending checks.

- Only `main` integrates index tables and approved scope. A request commits its work-file stub
  and index row on `main` as `proposed`, which allocates the ID; approval sets `approved`.
- Workers edit only their own work file and the design prose that ships with their feature.
  Record integration and delivery as separate stages against the exact commits. Set
  `status: done` on `main` when the item's criteria and verification are complete. Its owner can
  then close the live record with `work finish <id>`.
- A changed or reverted decision is a new work item with `supersedes`. A finished item's outcome
  is never rewritten.
- A backfilled item whose approval date comes only from handoff records reads
  `approved: user, <date> (inferred from handoff history)`. One with no traceable approval reads
  `approved: unrecorded (<role>-shipped, <date>)`, dated by its first shipping commit.
- Work files are public: no session IDs, hostnames, local home-directory paths or quoted
  conversation, only short approval references.
- See [Development](development.md#verification-and-ci) for CI's `docs/`-only classification.
  The deployment serves the built site, which excludes `docs/`.

## Navigation

[Documentation](../README.md) · [Design areas](../design/README.md) · [Rules index](../work/index/rules.md) · [Project](../../README.md)
