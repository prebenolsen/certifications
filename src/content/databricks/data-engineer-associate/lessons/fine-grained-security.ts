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
    'Row filters, column masks and dynamic views show each group different rows and values from the same table. ABAC policies apply the same protection to many tables through tags.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'One table, three audiences',
      body: 'The `customers` table serves three groups. **EU analysts** may only see EU rows (GDPR). **Support** needs most columns but not full email addresses. **Finance** needs everything.\n\nOne option is a filtered copy of the table for each group. The copies use extra storage, drift out of date, and each need their own permissions. Fine-grained security instead keeps **one table** and shows each reader only the rows and values that reader may see.',
      atWork:
        'Whenever someone proposes “a filtered copy of the table for team X”, consider a row filter or column mask first.',
    },
    {
      id: 'concept-rowfilter',
      type: 'concept',
      title: 'Row filters: which rows a reader sees',
      body: 'A **row filter** is a SQL function attached to a table. On every query, Unity Catalog calls the function for each row, passing the columns you chose as arguments. Unity Catalog keeps the row only if the function returns **TRUE**. Rows where the function returns FALSE **or NULL** are left out of the result, with no error or message.\n\nThe function usually checks who is running the query. For example, `is_account_group_member(\'global_analysts\') OR region = \'EU\'` shows every row to members of the `global_analysts` group and only EU rows to everyone else. The filter applies wherever the query comes from: a notebook, a dashboard or a JDBC client.',
      takeaways: [
        'A row filter is a SQL function that returns TRUE or FALSE for each row.',
        'A row is hidden when the function returns FALSE or NULL. The reader gets no sign that rows are missing.',
        'A table can have only **one** row filter.',
      ],
    },
    {
      id: 'concept-colmask',
      type: 'concept',
      title: 'Column masks: hiding values, not columns',
      body: 'A **column mask** is a function attached to one column. Unity Catalog passes the column’s value as the function’s **first argument** and shows the function’s result in its place. Authorized readers get the real value; everyone else gets `NULL`, `\'***\'` or a partial value like `j***@acme.com`. The function must return the column’s data type, or a type that can be cast to it.\n\nThe column stays in the schema, so existing queries still run. A filter or join on the masked column uses the masked value, though, so its result can differ between readers.\n\nA mask function can also read other columns of the same row, passed with `USING COLUMNS (…)`. For example, a mask can receive `region` and show the real email only to the support group for that region.',
      takeaways: [
        'A column mask is a function whose first parameter is the masked column.',
        'The column stays in the schema; readers without access see a replaced value.',
        'Each column can have one mask. A table can have masks on many columns.',
      ],
    },
    {
      id: 'concept-identity-functions',
      type: 'concept',
      title: 'Identity functions: checking who runs the query',
      body: 'Row filters, column masks and dynamic views call these functions to find out who is running the query:\n\n• **`current_user()`** returns the querying user’s email (or a service principal’s ID). Use `current_user()` to match a row to its owner: `owner_email = current_user()`.\n• **`is_account_group_member(\'grp\')`** returns TRUE if the user belongs to that **account-level** group, directly or through nested groups. Use this function in Unity Catalog.\n• **`is_member(\'grp\')`** is the older check. It sees only groups in the **current workspace**: workspace-local groups, and account-level groups assigned to that workspace. The same user can therefore pass the check in one workspace and fail it in another, so avoid `is_member()` in Unity Catalog rules.',
      takeaways: [
        'Per-user rules: `current_user()`.',
        'Per-group rules: `is_account_group_member()` (account groups).',
        '`is_member()` depends on which workspace runs the query; avoid it in Unity Catalog.',
      ],
    },
    {
      id: 'example-masks',
      type: 'example',
      title: 'Attaching a filter and a mask',
      intro: 'A row filter and a column mask each take two steps: create a function, then attach the function with `ALTER TABLE`.',
      code: {
        language: 'sql',
        content:
          "CREATE FUNCTION gov.fns.eu_only(region STRING)\n  RETURN is_account_group_member('global_analysts') OR region = 'EU';\nALTER TABLE crm.core.customers SET ROW FILTER gov.fns.eu_only ON (region);\n\nCREATE FUNCTION gov.fns.mask_email(email STRING)\n  RETURN CASE WHEN is_account_group_member('pii_readers') THEN email\n              ELSE concat(left(email, 1), '***') END;\nALTER TABLE crm.core.customers ALTER COLUMN email SET MASK gov.fns.mask_email;\n\n-- Remove them (drop the filter BEFORE dropping its function)\nALTER TABLE crm.core.customers DROP ROW FILTER;\nALTER TABLE crm.core.customers ALTER COLUMN email DROP MASK;",
      },
      explanation:
        'Members of `global_analysts` see all rows; everyone else sees only EU rows. Members of `pii_readers` see real email addresses; everyone else sees the first letter and three asterisks, such as `j***`.\n\nA filter or mask can also be set when the table is created: `CREATE TABLE … WITH ROW FILTER gov.fns.eu_only ON (region)` for the filter, and `email STRING MASK gov.fns.mask_email` in the column list for the mask.',
    },
    {
      id: 'concept-who-applies',
      type: 'concept',
      title: 'Who can apply filters and masks, and where they run',
      body: 'Setting a row filter or mask requires **ownership of the table** (or `MANAGE` and `SELECT` on it), plus **`EXECUTE`** on the function. Readers of the table do not need `EXECUTE`.\n\nThe compute that reads the table must support filters and masks:\n\n• Serverless compute and SQL warehouses support them.\n• **Standard access mode** needs Databricks Runtime 12.2 LTS or above.\n• **Dedicated access mode** needs Databricks Runtime 15.4 LTS or above to read and 16.3 or above to write, in a workspace with serverless enabled. Serverless compute does the filtering, then passes the permitted data to the cluster.\n\nRuntimes below 12.2 LTS **fail securely**: the query returns no data, never unfiltered data.',
      takeaways: [
        'To apply a filter or mask, be the table owner (or hold `MANAGE` and `SELECT`) and hold `EXECUTE` on the function.',
        'Unsupported compute never returns unfiltered data.',
      ],
    },
    {
      id: 'concept-filter-limits',
      type: 'concept',
      title: 'Limitations of row filters and column masks',
      body: '• **One row filter per table.** Combine conditions inside one function.\n• **Filters and masks attach to tables, not views.** To restrict a view, use a dynamic view, covered later in this lesson.\n• **No time travel and no cloning** on a table with a row filter or column mask.\n• **Filtered or masked tables cannot be shared with Delta Sharing**, the feature for sharing live data with other organizations (next lesson). Instead, share a view that selects only the permitted rows and columns from a table without a filter or mask.\n• **Drop the filter before its function.** If the function is dropped first, nobody can read the table.',
      takeaways: [
        'Row filters and column masks attach to tables, not views.',
        'A table with a filter or mask loses time travel, cloning and Delta Sharing.',
      ],
    },
    {
      id: 'tf-null-filter',
      type: 'truefalse',
      statement:
        'If a row filter function returns NULL for a row, Unity Catalog shows that row, since NULL is not FALSE.',
      answer: false,
      explanation:
        'A row is kept only when the filter returns **TRUE**. Rows for which the filter returns FALSE **or NULL** are removed. For example, the filter `region = \'EU\'` returns NULL for a row with no region, so that row is hidden unless the function handles NULL explicitly.',
    },
    {
      id: 'concept-dynamic-views',
      type: 'concept',
      title: 'Dynamic views: the view-based alternative',
      body: 'A **dynamic view** is an ordinary view whose SQL uses identity functions, so its output depends on who queries it. A `WHERE` clause with `is_account_group_member()` filters rows; a `CASE` expression masks a column.\n\nIn Unity Catalog, readers need `SELECT` on the **view**, not on the tables underneath. So grant readers access to the view and grant nothing on the base table.\n\nUse a dynamic view when the restricted data should be a **separate object**: a subset to share with Delta Sharing, or one view joining several tables. Use row filters and column masks when the **table itself** must be safe for everyone who can read it.',
      takeaways: [
        'A dynamic view uses identity functions in `WHERE` to filter rows and in `CASE` to mask values.',
        'Readers need `SELECT` on the view, not the base table.',
        'A dynamic view protects the data only from people who have no `SELECT` on the base table.',
      ],
    },
    {
      id: 'example-dynamic-view',
      type: 'example',
      title: 'A dynamic view that filters rows and masks a column',
      code: {
        language: 'sql',
        content:
          "CREATE VIEW crm.shared.customers_v AS\nSELECT\n  id,\n  region,\n  CASE WHEN is_account_group_member('pii_readers') THEN email\n       ELSE '***' END AS email\nFROM crm.core.customers\nWHERE is_account_group_member('global_analysts') OR region = 'EU';\n\nGRANT SELECT ON VIEW crm.shared.customers_v TO `support`;\n-- support gets nothing on crm.core.customers itself",
      },
      explanation:
        'The view’s owner needs `SELECT` on the base table; readers do not. Readers do need `USE CATALOG` on `crm` and `USE SCHEMA` on `crm.shared` to reach the view. Anyone later granted `SELECT` on `crm.core.customers`, or on its schema, can query the table directly and see every row and email address.',
    },
    {
      id: 'diagram-view-vs-filter',
      type: 'diagram',
      title: 'Dynamic view vs row filter / column mask',
      spec: {
        kind: 'compare',
        left: {
          label: 'Dynamic view',
          sublabel: 'rule stored in a separate view',
          tone: 'accent',
          items: [
            'A separate object readers query instead',
            'Readers must have no access to the base table',
            'Can be shared via Delta Sharing',
            'Can join or reshape several tables',
          ],
        },
        right: {
          label: 'Row filter / column mask',
          sublabel: 'rule attached to the table',
          tone: 'good',
          items: [
            'Applies to every query on the table',
            'Safe to grant the table itself to readers',
            'Not shareable via Delta Sharing',
            'No time travel or clones on the table',
          ],
        },
      },
      caption: 'Both approaches use the same identity functions. The difference is which object carries the rule.',
    },
    {
      id: 'mistake-view-security',
      type: 'mistake',
      title: '“A filtered view is the same as a row filter”',
      myth: '“We already handle this with views: `CREATE VIEW eu_customers AS SELECT … WHERE region = \'EU\'` and a grant on the view.”',
      reality:
        'A view protects only the people who query **the view**. Anyone granted or inheriting `SELECT` on the base table or its schema bypasses the view, and a schema-level grant can give that access by accident. Row filters and column masks attach to **the table itself**, so they apply to every query on the table.',
    },
    {
      id: 'mcq-identity',
      type: 'mcq',
      question:
        'Regional managers belong to account-level groups such as `mgr_emea` and `mgr_apac`. Each must see only their region’s rows in `sales.core.orders`, while the `finance` group sees all rows. The table is queried from several workspaces, and the groups are not assigned to all of them. Which row filter function fits?',
      options: [
        { id: 'a', text: "`RETURN is_account_group_member('finance') OR (region = 'EMEA' AND is_account_group_member('mgr_emea')) OR (region = 'APAC' AND is_account_group_member('mgr_apac'))`" },
        { id: 'b', text: "`RETURN is_member('finance') OR (region = 'EMEA' AND is_member('mgr_emea')) OR (region = 'APAC' AND is_member('mgr_apac'))`" },
        { id: 'c', text: "`RETURN current_user() = 'finance' OR (region = 'EMEA' AND current_user() = 'mgr_emea') OR (region = 'APAC' AND current_user() = 'mgr_apac')`" },
        { id: 'd', text: "`RETURN region IN ('EMEA', 'APAC')`" },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'Checks account-level membership, which is the same in every workspace: finance sees everything, and each manager sees only the region of a group they belong to.',
        b: '`is_member()` finds an account-level group only in workspaces where the group is assigned. In the other workspaces, finance and the managers would see no rows.',
        c: '`current_user()` returns the user’s email, not a group, so none of these comparisons is ever TRUE and nobody sees any rows.',
        d: 'The function has no identity check, so every reader sees the same EMEA and APAC rows.',
      },
      explanation:
        'Group-based row security in Unity Catalog uses **`is_account_group_member()`**, which checks account-level groups (including nested membership). `current_user()` returns the user’s email and suits per-user rules. `is_member()` checks only workspace-local groups and account-level groups assigned to the current workspace, so its result can change from one workspace to another.',
      examObjective:
        'Understand column-level masking and row-level security to restrict data visibility based on user groups.',
    },
    {
      id: 'concept-abac',
      type: 'concept',
      title: 'ABAC: policies that follow tags',
      body: 'Attaching functions table by table does not scale to thousands of tables. With **attribute-based access control (ABAC)**, Unity Catalog applies a rule based on **tags**: labels, with a key and an optional value, attached to tables and columns. One rule can say: “mask every column where the tag `pii` has the value `email`, for everyone outside `pii_readers`”.\n\nSuch a rule is called a **policy**. A policy is attached to a catalog, schema or table and covers every matching table inside, **including tables created later**. A new column is protected as soon as the column gets the tag.\n\nA policy uses the same kind of filter and mask functions as before. The policy replaces the `ALTER TABLE` statement for each table.',
      takeaways: [
        'An ABAC policy finds the columns to protect by their **tags**.',
        'A policy on a catalog or schema covers current and future tables that carry the tag.',
        'ABAC uses the same filter and mask functions, managed in one place.',
      ],
    },
    {
      id: 'concept-governed-tags',
      type: 'concept',
      title: 'Governed tags: the tags that policies use',
      body: 'An ordinary tag is free text: anyone with the `APPLY TAG` privilege on an object can write any key and value. A typo or a wrong value would leave a sensitive column unprotected, so ABAC policies do not use ordinary tags.\n\nABAC policies match **governed tags**. A governed tag is defined at the **account level** with a fixed key and a list of allowed values, for example the key `sensitivity` with the values `low` and `high`. Assigning a governed tag takes two privileges: `ASSIGN` on the tag and `APPLY TAG` on the object. Being a table’s owner is therefore not enough to assign a governed tag.\n\nTable owners also cannot override or remove a policy that an admin attached to the catalog or schema above the table.',
      takeaways: [
        'A governed tag has an account-level key, allowed values, and a permission for who may assign it.',
        'ABAC policies match governed tags only, and table owners cannot override a policy set above the table.',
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
        'The policy says: on every table in the `finance` catalog, pass any column tagged `credit_card` through `mask_last4`, a function that shows only the last four digits of the card number. The policy applies to `account users`, the built-in group of all users in the account. `EXCEPT` leaves out the fraud team, who see the full number.\n\nAn optional `WHEN has_tag_value(\'sensitivity\', \'high\')` limits the policy to tables that carry that tag.',
    },
    {
      id: 'concept-abac-rules',
      type: 'concept',
      title: 'Who can create policies, and which compute can read the tables',
      body: 'Creating a policy requires **`MANAGE`** on (or ownership of) the catalog, schema or table it attaches to, plus **`EXECUTE`** on the function the policy uses. Policies on the whole metastore are in Beta and need a metastore admin.\n\nReading a table protected by ABAC needs serverless compute, or a cluster in standard or dedicated access mode on Databricks Runtime 16.4 or above. Older runtimes cannot read the table at all.\n\nRow filter and column mask policies are generally available. ABAC also has a **DENY policy**, in Beta. A DENY policy can block only the privilege `MANAGE ACCESS CONTROL` (the right to change permissions), so a DENY policy cannot stop anyone from reading data.\n\nUnlike a table with its own filter or mask, a table protected by a policy can be shared with Delta Sharing if the share’s owner is listed after `EXCEPT`. The recipient then sees the unfiltered data.',
      takeaways: [
        'To create a policy, hold `MANAGE` on (or own) the catalog, schema or table, and hold `EXECUTE` on the function.',
        'Runtimes below 16.4 cannot read tables protected by ABAC.',
      ],
    },
    {
      id: 'diagram-abac',
      type: 'diagram',
      title: 'Rules set table by table vs ABAC policies',
      spec: {
        kind: 'compare',
        left: {
          label: 'Table by table',
          sublabel: 'row filters and masks set by hand',
          tone: 'warn',
          items: [
            'One `ALTER TABLE` per filter and per masked column',
            'Work grows with the number of tables',
            'New tables are unprotected until someone adds the rule',
          ],
        },
        right: {
          label: 'ABAC policies',
          sublabel: 'rules matched by governed tags',
          tone: 'good',
          items: [
            'One policy masks every column tagged `credit_card`',
            'Attached to a catalog or schema, managed centrally',
            'New columns are protected once they are tagged',
          ],
        },
      },
      caption: 'A reader sees the same filtered rows and masked values either way. ABAC changes how the rules are managed.',
    },
    {
      id: 'mcq-finegrained',
      type: 'mcq',
      question:
        'A governance team must mask national ID numbers for everyone outside a small compliance group. The rule must cover every current and future table in a catalog with thousands of tables, and must be managed centrally. Which approach fits?',
      options: [
        { id: 'a', text: 'Attach a column mask function manually to each national-ID column found today.' },
        { id: 'b', text: 'Tag national-ID columns with a governed tag and create an ABAC column-mask policy on the catalog.' },
        { id: 'c', text: 'Create a masked dynamic view of every table and ask users to query the views instead.' },
        { id: 'd', text: '`DENY SELECT` on every table containing such columns to everyone outside compliance.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Manual masks cover only the columns found today. New tables start unprotected, and each column needs its own `ALTER TABLE` statement.',
        b: 'One policy on the catalog covers every tagged column, including columns tagged later. The policy’s `EXCEPT` clause lets the compliance group see real values.',
        c: 'A view per table doubles the object count, and anyone with base-table access bypasses the views.',
        d: '`DENY` is not supported in Unity Catalog, and blocking whole tables is far more than masking one column.',
      },
      explanation:
        '“Centrally”, “thousands of tables” and “future tables” point to **ABAC**. A column-mask policy attached to a catalog or schema matches columns by **governed tag**, so a new column is masked once the column is tagged. `EXCEPT` names the group that may see real values. Masks attached by hand do not cover new tables, and anyone with access to the base table can bypass a view.',
      examObjective:
        'Understand Unity Catalog ABAC policies to centrally control row-level filtering and column masking for sensitive data.',
    },
    {
      id: 'flash-rls',
      type: 'flashcard',
      front: 'Row filter vs column mask — what does each hide, and what does each function return?',
      back: 'A **row filter** hides whole rows. The function returns a BOOLEAN, and a row is kept only if the result is TRUE.\n\nA **column mask** hides the values in one column. The function returns a value of the column’s data type, either the real value or a replacement.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now control access to rows and columns',
      points: [
        '**Row filters** hide every row for which the function returns FALSE or NULL. A table can have one row filter.',
        '**Column masks** replace a column’s values. The column’s value is the function’s first argument, and the schema does not change.',
        'Use `is_account_group_member()` for group rules and `current_user()` for per-user rules. `is_member()` depends on the workspace, so avoid it.',
        'Applying a filter or mask takes table ownership (or `MANAGE` and `SELECT`) plus `EXECUTE` on the function. The table then loses time travel, cloning and Delta Sharing.',
        '**Dynamic views** restrict data through a separate object. Readers need `SELECT` on the view and must not have `SELECT` on the base table.',
        '**ABAC** policies match **governed tags**, attach to a catalog, schema or table, and cover future tagged columns. `EXCEPT` excludes a group from the rule.',
      ],
      closing: 'The last lesson covers how to see what happened to data, with lineage and audit logs, and how to share data outside your organization. 🔍',
    },
  ],
}
