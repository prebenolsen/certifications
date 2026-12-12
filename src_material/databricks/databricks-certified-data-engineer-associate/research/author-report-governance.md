# Author report — Module 7 `governance`

Date: 2026-12-12. Lessons: `managed-external-tables` (R), `access-control` (R), `fine-grained-security` (R), `lineage-audit-sharing` (N).

## Gate status

- **`tsc`:** all four files compile cleanly when checked in isolation.
- **`eslint`:** all four files are clean.
- **`npm run validate`:** passes for all four files. The repo-wide `typecheck`, `validate` and `glossary` currently fail. The cause is a syntax error in another author's in-progress `unity-catalog-objects.ts` (line 81). To get a result, I ran `validate` on a scratch copy of the repo with that file replaced by its `planned()` stub. My four lessons produced zero warnings. The one warning reported belongs to `triggers-scheduling`, which is not mine.
- **`npm run glossary`:** not run, because it is blocked by the same file. The lead should run it after integration.
- **Interactive checks:** 15 across the module.

## 1. Per lesson

### `managed-external-tables` — 9 → 19 cards, ~13 min
- **Kept and rewritten:** hook, concept-two-kinds, diagram-managed-external, example-create, concept-convert, mistake-external-safer, mcq-drop, flash-managed, recap.
- `mcq-drop` had a false option ("managed cleanup = VACUUM") and a vague option ("90 days"). The stem now hinges on `LOCATION` and a 3-month gap, set against the 7-day UNDROP window and its 30-day maximum.
- `concept-convert` now covers `SET MANAGED` per verify §9: Delta only, DBR 17.3 LTS+ or serverless, OWNER or MANAGE, keeps name, grants, views and history, a brief writer pause, and `UNSET MANAGED` rollback within 14 days.
- **New:**
  - concept-managed-features (predictive optimization; Delta/Iceberg formats; external formats)
  - concept-storage-access (storage credential and external location recap; `CREATE EXTERNAL TABLE`; no overlap)
  - example-describe (`DESCRIBE TABLE EXTENDED` / `DETAIL` / `EXTERNAL LOCATION`, the instructor's exam tip)
  - concept-undrop, example-undrop, tf-undrop (7-day default, 0 h–30 d, `SHOW TABLES DROPPED`, `WITH ID`; PK/FK not restored)
  - concept-volumes (managed vs external volumes, DROP rule, `READ VOLUME`/`WRITE VOLUME`)
  - concept-foreign (foreign tables, `hive_metastore` legacy)
  - example-convert (managed → external = copy; CSV → managed via CTAS)
  - mcq-convert
- **Removed:** none.

### `access-control` — 10 → 23 cards, ~16 min
- **DENY correction (the critical fix):**
  - `example-grants` is now Unity Catalog only: GRANT/REVOKE/BROWSE/MODIFY/OWNER TO/SHOW GRANTS. It explains that REVOKE cannot carve out an exception from an inherited grant.
  - `mistake-revoke-deny` now teaches that, in Unity Catalog, neither a table-level REVOKE nor DENY works. The fix is restructuring grants, or a filter, mask or ABAC policy.
  - The recap was rewritten.
- **New DENY cards:**
  - concept-no-deny: additive model; DENY is `hive_metastore`-only; how to express exclusions instead; ABAC DENY policies are Beta and cover `MANAGE ACCESS CONTROL` only.
  - diagram-deny: Unity Catalog vs legacy HMS table ACLs.
  - example-hms-deny: legacy DENY beats the inherited GRANT; REVOKE undoes it.
  - tf-deny.
  - mcq-deny: the requested MCQ testing exactly this distinction.
- **Other new cards:**
  - concept-scopes (workspace ACLs vs account roles vs UC privileges)
  - concept-privileges (full list; **MODIFY** covers all writes; ALL PRIVILEGES excludes MANAGE)
  - concept-browse-manage
  - concept-ownership (who can grant; `ALTER … OWNER TO`)
  - concept-service-principals (API-only; Manager vs User role; Run as)
  - concept-admin-roles (account / workspace / metastore admin)
  - mcq-service-principal
  - flash-privileges
- **Expanded:** concept-principals now covers account-level principals and identity federation.
- **INSERT/UPDATE/DELETE Beta privileges:** deliberately not mentioned. `MODIFY` is taught as the standard write privilege.
- **Removed:** none.

### `fine-grained-security` — 10 → 21 cards, ~15 min
- **Kept and rewritten:** all 10 ids.
- **Row-filter content:** concept-rowfilter now covers the FALSE/NULL rule and the one-filter-per-table limit. example-masks now has fully qualified functions, DROP syntax, and the inline form at create time.
- **ABAC content:** concept-abac now mentions attachment at catalog, schema or table level. mcq-finegrained now uses a governed tag plus a policy with `EXCEPT`, and option d is now DENY.
- **New:**
  - concept-identity-functions (`current_user`, `is_account_group_member`, legacy `is_member`)
  - concept-who-applies (owner or MANAGE+SELECT, plus EXECUTE; compute; fail-secure)
  - concept-filter-limits (views, time travel/clones, Delta Sharing, drop order)
  - tf-null-filter
  - concept-dynamic-views, example-dynamic-view (readers need SELECT on the view only), diagram-view-vs-filter
  - mcq-identity
  - concept-governed-tags
  - example-abac (`CREATE POLICY` syntax from verify §14)
  - concept-abac-rules (who creates; compute; GA vs Beta)
- **Removed:** none.

### `lineage-audit-sharing` — new, 19 cards, ~13 min
- Lineage: concept-lineage, concept-lineage-where, tf-lineage.
- System tables and audit: concept-system-tables, example-system-tables, concept-audit-delivery, mcq-audit.
- Delta Sharing: concept-sharing (Delta Sharing, now OpenSharing), example-sharing, diagram-sharing-modes.
- Lakehouse Federation: concept-federation, diagram-federation (vs Lakeflow Connect), mcq-federation.
- Catalog layout: concept-layout (catalog per environment or business unit, groups, workspace binding), example-layout, tf-binding.
- Wrap-up: flash-sharing; recap with a course-ending closing that points to the module quizzes, the review list and the exam guide.
- **Exam objectives:**
  - `mcq-audit` uses the Section 1 Unity Catalog objective.
  - `mcq-federation` uses the Section 2 "Prioritize between Auto Loader, Lakeflow Connect…" objective, with whitespace normalized.

## 2. Glossary candidates

| Term | Aliases | Definition | Taught in | Source |
|---|---|---|---|---|
| storage credential | — | A Unity Catalog object wrapping a cloud identity (e.g. an AWS IAM role) that Databricks uses to reach cloud storage. | `unity-catalog-objects` (primary); recapped in `managed-external-tables` | verify §8 |
| external location | — | A Unity Catalog object pairing a cloud storage path with a storage credential; the securable on which `CREATE EXTERNAL TABLE`, `READ FILES`, etc. are granted. Paths may not overlap. | `unity-catalog-objects`; recapped in `managed-external-tables` | verify §8 |
| volume | Unity Catalog volume, managed volume, external volume | A governed folder of non-tabular files at `/Volumes/<catalog>/<schema>/<volume>/…`; managed volumes' files are deleted on DROP, external volumes' are not. | `unity-catalog-objects`, `managed-external-tables` | verify §8 |
| foreign catalog | foreign table | A Unity Catalog catalog that mirrors an external database via Lakehouse Federation; read-only, queried live. | `lineage-audit-sharing` (with `lakeflow-connect`) | verify §15 |
| UNDROP | `SHOW TABLES DROPPED` | Restores a dropped table (data, history, grants) within the retention window, 7 days by default for managed tables. | `managed-external-tables` | verify §9 |
| service principal | SP | An API-only Databricks identity for automation (jobs, CI/CD); granted privileges like a user. | `access-control` | verify "Added by governance author" |
| Service Principal User | — | The account role that lets a user run jobs as a given service principal (distinct from Service Principal Manager). | `access-control` | same |
| metastore admin | — | Optional Unity Catalog role that can manage privileges and ownership on any securable in the metastore. | `access-control` | verify §12 |
| table access control (legacy) | Hive metastore table ACLs, `DENY` | The pre-Unity-Catalog privilege model on `hive_metastore`, which has a `DENY` statement that overrides grants. Unity Catalog is grant-only. | `access-control` | verify §11 |
| row filter / column mask | — | SQL functions attached to a table that hide rows (boolean) or replace column values per reader. Probably too generic for the glossary; listed for the lead to decide. | `fine-grained-security` | verify §13 |
| ABAC | attribute-based access control, policy, `CREATE POLICY` | Unity Catalog policies attached to a catalog, schema or table that apply row filters or column masks to columns matched by governed tags, covering future tables. | `fine-grained-security` | verify §14 |
| governed tag | — | An account-level tag with a fixed key, allowed values, and controlled assignment; ABAC policies match on them. | `fine-grained-security` | verify §14 |
| system tables | `system` catalog, `system.access.audit` | Databricks-maintained read-only tables in the `system` catalog recording audit events, lineage, billing, jobs, compute and query history. | `lineage-audit-sharing` | verify §15 |
| OpenSharing | — | **Add as an alias of the existing Delta Sharing term**: Databricks' 2026 name for Delta Sharing. Its `introducedIn` should add `lineage-audit-sharing`. | `lineage-audit-sharing` | verify §15 |
| workspace-catalog binding | catalog binding, isolation mode | Restricting a catalog to named workspaces (optionally read-only); by default every catalog is reachable from every workspace on the metastore. | `lineage-audit-sharing` | verify "Added by governance author" |

Existing glossary terms used, which I did not define again:
- `dynamic view`, `data lineage`, `Lakehouse Federation`: add `fine-grained-security` or `lineage-audit-sharing` to their `introducedIn` lists. These lessons now teach them properly.
- `Catalog Explorer` and `predictive optimization`: glossed inline at the point of use.

## 3. Transcript items deliberately left out

- **"Unmanaged" as a separate table type:** in Unity Catalog, unmanaged and external are the same thing (transcript part 5 suspect list).
- **Separate INSERT/UPDATE/DELETE privileges:** these are wrong as the instructor framed them. The Beta granular privileges are not mentioned; `MODIFY` is taught.
- **Lineage "one year":** replaced with the verify-file figures (system tables keep 395 days; Catalog Explorer keeps lineage indefinitely).
- **Belongs to `unity-catalog-objects` (Module 1), not this module:**
  - the AWS IAM, CloudFormation and external-location lab walkthrough, and its failure modes
  - `DESCRIBE CATALOG`, `CONNECTION`, `CREDENTIAL`, `FUNCTION`, `PROCEDURE` and `QUERY`
  - temp and global temp views, and metric views
  - This module keeps only the DESCRIBE commands needed for table type and location, plus SHARE, RECIPIENT and PROVIDER.
- **UDF creation basics:** covered in the transformation modules. Here, functions appear only as filter and mask bodies.
- **Audit-log "overwrite possible"** (from course-plan.md): not in the verify file and not verified, so it is omitted.
- **ABAC GRANT policies, service policies, identity attributes:** omitted as outside the exam objective, which is filters and masks. The Beta DENY policy is mentioned only to stop learners mistaking it for a Unity Catalog DENY.
- **Catalog federation** (HMS, Glue): omitted. Only query federation is taught, as the exam-relevant contrast with ingestion.

## 4. Facts verified or hedged

- **Verified against docs.databricks.com and added to `verify-platform-governance.md` under "Added by governance author":**
  - Service Principal Manager and User roles
  - workspace-catalog binding: the default is open; once bound, access from other workspaces is denied even with grants; read-only option; UI and CLI steps; no SQL form
  - legacy DENY semantics: precedence over grants; REVOKE undoes it
- **Not in the verify file, taught from well-established knowledge:**
  - the `ALTER … OWNER TO` syntax
  - Delta Sharing SQL (`CREATE SHARE`, `ALTER SHARE … ADD TABLE`, `CREATE RECIPIENT … USING ID`, `GRANT SELECT ON SHARE … TO RECIPIENT`, `CREATE CATALOG … USING SHARE`)
  - Federation objects: `connection` and `foreign catalog` (named only, no syntax shown)
  - column names in system tables (`user_identity.email`, `action_name`, `request_params.full_name_arg`, `source_table_full_name`/`target_table_full_name`, `entity_type`, `billing_origin_product`, `usage_quantity`, `usage_date`)
  - In Unity Catalog, readers of a view need `SELECT` on the view only, not on the base tables.
  - Workspace ACL level names (CAN READ, CAN RUN, CAN EDIT, CAN MANAGE for notebooks).
  - These are worth a spot-check by the lead.
- **Hedged:**
  - **Managed volume DROP:** stated as "files are deleted", with no timing, because the exact delay is unverified.
  - **Open-sharing diagram:** avoids listing which asset types open recipients can receive.
  - **Row-filter regional-manager MCQ:** uses literal group names inside `is_account_group_member()`, because I could not confirm that the argument may be a non-literal expression.
