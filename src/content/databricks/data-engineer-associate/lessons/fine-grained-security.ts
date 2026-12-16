import type { Lesson } from '@/types/content'

/**
 * Lesson: row-level security, column masking, dynamic views, and ABAC.
 * Maps to exam Section 7 (understand column-level masking and row-level
 * security; understand Unity Catalog ABAC policies for centralized row
 * filtering and column masking).
 *
 * v2 rebuild: added the identity functions, function rules and limitations of
 * row filters and masks, dynamic views as the view-based alternative, governed
 * tags, real `CREATE POLICY` syntax, and who can create policies.
 * Facts: research/verify-platform-governance.md §13–§14.
 */
export const fineGrainedSecurityLesson: Lesson = {
  id: 'fine-grained-security',
  title: 'Row filters, column masks & ABAC',
  summary:
    'When table-level access is too blunt: showing each group a different slice of the same table, with filters, masks and dynamic views — and scaling that with tag-driven ABAC policies.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'One table, three audiences',
      body: 'The `customers` table serves three groups. **EU analysts** may only see EU rows (GDPR). **Support** needs most columns but not full email addresses. **Finance** needs everything.\n\nThe blunt fix, three filtered copies of the table, triples storage, drifts out of date, and *still* leaves the original exposed. Fine-grained security keeps **one table** that shows each reader exactly what they may see.',
      atWork:
        'Whenever someone proposes “a filtered copy of the table for team X”, row filters and column masks are the answer.',
    },
    {
      id: 'concept-rowfilter',
      type: 'concept',
      title: 'Row filters: which rows a reader sees',
      body: 'A **row filter** is a SQL function attached to a table. On every query, Unity Catalog calls the function for each row, passing the columns you chose as arguments. Unity Catalog keeps the row only if the function returns **TRUE**. Rows where the function returns FALSE **or NULL** are silently removed.\n\nInside the function, an identity check decides what applies. `is_account_group_member(\'global_analysts\') OR region = \'EU\'` shows global analysts everything and everyone else only EU rows. Same query, different readers, different results, on every path: notebooks, dashboards, JDBC clients.',
      takeaways: [
        'Row filter = boolean SQL function attached to the table.',
        'FALSE or NULL → row hidden. The reader cannot tell the row existed.',
        'A table can have only **one** row filter.',
      ],
    },
    {
      id: 'concept-colmask',
      type: 'concept',
      title: 'Column masks: hiding values, not columns',
      body: 'A **column mask** is a function attached to one column. Unity Catalog passes the column’s value as the function’s **first argument** and shows the function’s result in its place. Authorized readers get the real value; everyone else gets `NULL`, `\'***\'` or a partial value like `j***@acme.com`. The return type must match the column.\n\nThe column stays in the schema, so `SELECT *`, joins and counts keep working. Only the sensitive **value** is replaced. Extra columns can be passed with `USING COLUMNS (…)`, for example to unmask a customer’s own row.',
      takeaways: [
        'Mask = function whose first parameter is the masked column.',
        'Queries keep working; only values change.',
        'One mask per column; many columns can be masked.',
      ],
    },
    {
      id: 'concept-identity-functions',
      type: 'concept',
      title: 'The identity functions inside the rules',
      body: 'Filters, masks and dynamic views decide by asking who is querying:\n\n• **`current_user()`** returns the querying user’s email (or a service principal’s ID). Use `current_user()` to match a row to its owner: `WHERE owner_email = current_user()`.\n• **`is_account_group_member(\'grp\')`** returns TRUE if the user belongs to that **account-level** group, directly or through nested groups. Use this function in Unity Catalog.\n• **`is_member(\'grp\')`** is the legacy check against **workspace-local** groups. Avoid `is_member()` in Unity Catalog rules: the same group name can mean different things in different workspaces.',
      takeaways: [
        'Per-user rules: `current_user()`.',
        'Per-group rules: `is_account_group_member()` (account groups).',
        '`is_member()` = legacy workspace groups.',
      ],
    },
    {
      id: 'example-masks',
      type: 'example',
      title: 'Attaching a filter and a mask',
      intro: 'A filter and a mask are each a function plus one `ALTER TABLE`:',
      code: {
        language: 'sql',
        content:
          "CREATE FUNCTION gov.fns.eu_only(region STRING)\n  RETURN is_account_group_member('global_analysts') OR region = 'EU';\nALTER TABLE crm.core.customers SET ROW FILTER gov.fns.eu_only ON (region);\n\nCREATE FUNCTION gov.fns.mask_email(email STRING)\n  RETURN CASE WHEN is_account_group_member('pii_readers') THEN email\n              ELSE concat(left(email, 1), '***') END;\nALTER TABLE crm.core.customers ALTER COLUMN email SET MASK gov.fns.mask_email;\n\n-- Remove them (drop the filter BEFORE dropping its function)\nALTER TABLE crm.core.customers DROP ROW FILTER;\nALTER TABLE crm.core.customers ALTER COLUMN email DROP MASK;",
      },
      explanation:
        'Members of `global_analysts` see all rows, everyone else only EU rows. Members of `pii_readers` see real emails, everyone else `j***`. Filters and masks can also be declared at creation: `CREATE TABLE … WITH ROW FILTER f ON (region)` and `email STRING MASK mask_email`.',
    },
    {
      id: 'concept-who-applies',
      type: 'concept',
      title: 'Who can apply filters and masks, and where they run',
      body: 'Setting a row filter or mask requires **ownership of the table** (or `MANAGE` and `SELECT` on it), plus **`EXECUTE`** on the function. Readers need nothing extra: the function runs on their behalf.\n\nEnforcement needs compute that supports it: serverless, SQL warehouses, standard access mode, or dedicated access mode on a recent runtime (which hands the filtering to serverless). Very old runtimes **fail securely**, returning no data rather than unfiltered data.',
      takeaways: [
        'Apply a filter or mask: owner (or `MANAGE` + `SELECT`) + `EXECUTE` on the function.',
        'Unsupported compute returns nothing, never the raw data.',
      ],
    },
    {
      id: 'concept-filter-limits',
      type: 'concept',
      title: 'Limitations worth knowing',
      body: '• **One row filter per table.** Combine conditions inside one function.\n• **Filters and masks attach to tables, not views.** To restrict a view, use a dynamic view (next card).\n• **No time travel and no cloning** on a table with a row filter or mask, or an old version would leak unfiltered data.\n• **Filtered or masked tables cannot be shared with Delta Sharing.** Share a view that selects only the permitted rows and columns instead.\n• **Drop the filter before its function**, or the table breaks.',
      takeaways: [
        'One filter per table; tables only, not views.',
        'No time travel, clones or Delta Sharing on filtered/masked tables.',
      ],
    },
    {
      id: 'tf-null-filter',
      type: 'truefalse',
      statement:
        'If a row filter function returns NULL for a row, Unity Catalog shows that row, since NULL is not FALSE.',
      answer: false,
      explanation:
        'A row is kept only when the filter returns **TRUE**. Rows for which the filter returns FALSE **or NULL** are removed. So a filter that compares a NULL value, such as `region = \'EU\'` on a row with no region, hides that row unless the function handles NULL explicitly.',
    },
    {
      id: 'concept-dynamic-views',
      type: 'concept',
      title: 'Dynamic views: the view-based alternative',
      body: 'A **dynamic view** is an ordinary view whose SQL uses identity functions, so its output depends on who queries it. A `WHERE` clause with `is_account_group_member()` filters rows; a `CASE` expression masks a column.\n\nIn Unity Catalog, readers of a view need `SELECT` on the **view** only, not on the tables underneath. The pattern: grant the view, grant nothing on the base table.\n\nDynamic views came first. Dynamic views still fit when the restricted data should be a **separate, curated object**: a subset to share with Delta Sharing, or one view joining several tables. Row filters and masks fit when the **table itself** must be safe for everyone who can read it.',
      takeaways: [
        'Dynamic view = view + identity functions in `WHERE`/`CASE`.',
        'Readers need `SELECT` on the view, not the base table.',
        'A dynamic view is secure only while nobody is granted the base table.',
      ],
    },
    {
      id: 'example-dynamic-view',
      type: 'example',
      title: 'A dynamic view doing both jobs',
      code: {
        language: 'sql',
        content:
          "CREATE VIEW crm.shared.customers_v AS\nSELECT\n  id,\n  region,\n  CASE WHEN is_account_group_member('pii_readers') THEN email\n       ELSE '***' END AS email\nFROM crm.core.customers\nWHERE is_account_group_member('global_analysts') OR region = 'EU';\n\nGRANT SELECT ON VIEW crm.shared.customers_v TO `support`;\n-- support gets nothing on crm.core.customers itself",
      },
      explanation:
        'The view’s owner needs `SELECT` on the base table; readers do not. If anyone is later granted `SELECT` on `crm.core.customers` (or on its schema), they bypass the view entirely.',
    },
    {
      id: 'diagram-view-vs-filter',
      type: 'diagram',
      title: 'Dynamic view vs row filter / column mask',
      spec: {
        kind: 'compare',
        left: {
          label: 'Dynamic view',
          sublabel: 'security around the table',
          tone: 'accent',
          items: [
            'A separate object readers query instead',
            'Base table must stay ungranted',
            'Can be shared via Delta Sharing',
            'Can join or reshape several tables',
          ],
        },
        right: {
          label: 'Row filter / column mask',
          sublabel: 'security in the table',
          tone: 'good',
          items: [
            'Applies to every query on the table',
            'No unprotected object left to find',
            'Not shareable via Delta Sharing',
            'No time travel or clones on the table',
          ],
        },
      },
      caption: 'Both approaches evaluate the same identity functions; they differ in which object carries the rule.',
    },
    {
      id: 'mistake-view-security',
      type: 'mistake',
      title: '“A filtered view is the same as a row filter”',
      myth: '“We already handle this with views: `CREATE VIEW eu_customers AS SELECT … WHERE region = \'EU\'` and a grant on the view.”',
      reality:
        'A view protects only the people who query **the view**. Anyone granted or inheriting `SELECT` on the base table or its schema bypasses the view, and schema-level grants make that easy to do by accident. Row filters and masks attach to **the table itself**, so every query path is covered. Use views for a separate curated object; use filters and masks when the table must be safe to grant.',
    },
    {
      id: 'mcq-identity',
      type: 'mcq',
      question:
        'Regional managers belong to account-level groups such as `mgr_emea` and `mgr_apac`. Each must see only their region’s rows in `sales.core.orders`, while the `finance` group sees all rows. Which row filter function fits?',
      options: [
        { id: 'a', text: "`RETURN is_account_group_member('finance') OR (region = 'EMEA' AND is_account_group_member('mgr_emea')) OR (region = 'APAC' AND is_account_group_member('mgr_apac'))`" },
        { id: 'b', text: "`RETURN is_member('finance') OR region = current_user()`" },
        { id: 'c', text: "`RETURN current_user() = 'finance'`" },
        { id: 'd', text: "`RETURN region IN ('EMEA', 'APAC')`" },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Checks account-group membership: finance sees everything; each manager sees only the region tied to a group they belong to.',
        b: '`is_member()` checks legacy workspace-local groups, and `current_user()` returns an email, which never equals a region.',
        c: '`current_user()` returns the user’s email, not a group, so this is never TRUE for normal users.',
        d: 'No identity check at all: every reader sees the same EMEA and APAC rows.',
      },
      explanation:
        'Group-based row security in Unity Catalog uses **`is_account_group_member()`**, which checks account-level groups (including nested membership). `current_user()` returns the user’s email and suits per-user rules. `is_member()` is the legacy check against workspace-local groups.',
      examObjective:
        'Understand column-level masking and row-level security to restrict data visibility based on user groups.',
    },
    {
      id: 'concept-abac',
      type: 'concept',
      title: 'ABAC: policies that follow tags',
      body: 'Attaching functions table by table works until there are thousands of tables. **Attribute-based access control (ABAC)** in Unity Catalog writes the rule once against **tags**: “mask every column tagged `pii=email` for everyone outside `pii_readers`”.\n\nA **policy** is attached to a catalog, schema or table and applies to every table beneath it, **including tables created later**. When a column gets the tag, the policy covers it. Underneath is the same row filter and column mask machinery, driven by tags instead of per-table `ALTER` statements.',
      takeaways: [
        'Policies target **tags** (attributes), not named objects.',
        'Attached high (catalog/schema), policies cover current and future tables.',
        'ABAC has the same enforcement as filters and masks; only the management differs.',
      ],
    },
    {
      id: 'concept-governed-tags',
      type: 'concept',
      title: 'Governed tags: tags you can trust a policy with',
      body: 'Ordinary tags are free-text labels anyone with `APPLY TAG` can set. A policy keyed on ordinary tags is only as reliable as the people tagging.\n\n**Governed tags** are defined at the **account level** with a fixed key and allowed values (`sensitivity`: `low` / `high`). Permissions control **who may assign them**. ABAC policies match on governed tags, so a table owner cannot remove protection by retagging a column. Nor can a table owner override a policy a higher-level admin defined.',
      takeaways: [
        'Governed tag = account-level key + allowed values + who may assign it.',
        'Policies match governed tags; table owners cannot override them.',
      ],
    },
    {
      id: 'example-abac',
      type: 'example',
      title: 'A column-mask policy in SQL',
      code: {
        language: 'sql',
        content:
          "CREATE POLICY mask_cards ON CATALOG finance\n  COLUMN MASK gov.fns.mask_last4\n  TO `account users` EXCEPT `fraud_team`\n  FOR TABLES\n  MATCH COLUMNS has_tag('credit_card') AS card\n  ON COLUMN card;\n\n-- Row filter policy shape:\n-- CREATE POLICY eu_rows ON SCHEMA crm.core\n--   ROW FILTER gov.fns.eu_only TO `account users` EXCEPT `global_analysts`\n--   FOR TABLES MATCH COLUMNS has_tag('region') AS r USING COLUMNS (r);",
      },
      explanation:
        'Read the policy as: on every table in `finance`, any column tagged `credit_card` goes through `mask_last4` for all users except the fraud team. `TO … EXCEPT …` expresses “everyone but”, which plain grants cannot. An optional `WHEN has_tag_value(\'sensitivity\', \'high\')` narrows which tables the policy applies to.',
    },
    {
      id: 'concept-abac-rules',
      type: 'concept',
      title: 'Who writes policies, and what they need',
      body: 'Creating a policy requires **`MANAGE`** on (or ownership of) the catalog, schema or table it attaches to, plus **`EXECUTE`** on the function it uses. Policies at metastore level are Beta and need a metastore admin.\n\nReading an ABAC-protected table needs recent compute: serverless, standard access mode on DBR 16.4+, or dedicated on 16.4+. Older runtimes cannot read the table at all.\n\nRow filter, column mask and grant policies are generally available. The ABAC **DENY policy** (Beta) denies only `MANAGE ACCESS CONTROL`; it does not block reading data.',
      takeaways: [
        'Create: `MANAGE`/owner on the scope + `EXECUTE` on the function.',
        'Old runtimes cannot read ABAC-secured tables.',
      ],
    },
    {
      id: 'diagram-abac',
      type: 'diagram',
      title: 'Per-object rules vs tag-driven policy',
      spec: {
        kind: 'compare',
        left: {
          label: 'Object-by-object',
          sublabel: 'row filters & masks by hand',
          tone: 'warn',
          items: [
            '`ALTER TABLE` per table, per column',
            'Precise, but effort grows with table count',
            'New tables are unprotected until someone remembers',
          ],
        },
        right: {
          label: 'ABAC policies',
          sublabel: 'rules bound to governed tags',
          tone: 'good',
          items: [
            'One policy: “tag `credit_card` ⇒ masked”',
            'Attached at catalog/schema, managed centrally',
            'New tagged columns are protected automatically',
          ],
        },
      },
      caption: 'ABAC changes how rules are managed, not what readers see.',
    },
    {
      id: 'mcq-finegrained',
      type: 'mcq',
      question:
        'A governance team must mask national ID numbers for everyone outside a small compliance group, in every current *and future* table across thousands of tables, managed centrally. Which approach fits?',
      options: [
        { id: 'a', text: 'Attach a column mask function manually to each national-ID column found today.' },
        { id: 'b', text: 'Tag national-ID columns with a governed tag and create an ABAC column-mask policy on the catalog, `TO account users EXCEPT compliance`.' },
        { id: 'c', text: 'Create masked dynamic views of every table and ask users to query the views.' },
        { id: 'd', text: '`DENY SELECT` on every table containing such columns to everyone outside compliance.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Manual masks cover today’s tables only; tomorrow’s tables start unprotected, and thousands of `ALTER` statements are unmanageable.',
        b: 'A tag-driven policy attached at catalog level applies estate-wide and automatically covers new tagged columns.',
        c: 'A view per table doubles the object count, and anyone with base-table access bypasses the views.',
        d: '`DENY` is not supported in Unity Catalog, and blocking whole tables is far more than masking one column.',
      },
      explanation:
        '“Centrally”, “thousands of tables” and “future tables” point to **ABAC**. A column-mask policy attached to a catalog or schema matches columns by **governed tag**, with `EXCEPT` for the group that may see real values. Per-table masks do not scale or cover new tables; views can be bypassed.',
      examObjective:
        'Understand Unity Catalog ABAC policies to centrally control row-level filtering and column masking for sensitive data.',
    },
    {
      id: 'flash-rls',
      type: 'flashcard',
      front: 'Row filter vs column mask — what does each hide, and what does each function return?',
      back: 'Row filter → **whole rows**; returns BOOLEAN (row kept only if TRUE). Column mask → **values in one column**; returns a value of the column’s type (real or redacted). Both are SQL functions attached to the table.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now secure data at every grain',
      points: [
        '**Row filters**: boolean function per table; FALSE/NULL hides the row; one per table.',
        '**Column masks**: function whose first argument is the column; values change, schema doesn’t.',
        'Group rules: `is_account_group_member()`. Per-user rules: `current_user()`. `is_member()` is legacy.',
        'Apply filters and masks: owner (or `MANAGE` + `SELECT`) + `EXECUTE`. Tables only, not views; no time travel, clones or Delta Sharing.',
        '**Dynamic views** restrict through a separate object; readers need `SELECT` on the view only.',
        '**ABAC** policies match **governed tags**, attach at catalog/schema/table, and cover future tables; `EXCEPT` expresses “everyone but”.',
      ],
      closing: 'You can now control who sees what. Last lesson: seeing what happened to data — lineage and audit logs — and sharing it beyond your workspace. 🔍',
    },
  ],
}
