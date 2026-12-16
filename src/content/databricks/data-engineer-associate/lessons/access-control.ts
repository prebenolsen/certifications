import type { Lesson } from '@/types/content'

/**
 * Lesson: access control — scopes, principals, privileges, ownership, GRANT /
 * REVOKE, and where DENY really applies.
 * Maps to exam Section 7 (configure access controls using the UI and SQL by
 * applying GRANT, REVOKE, and DENY privileges to principals at appropriate
 * levels of the security hierarchy).
 *
 * v2 rebuild: the v1 lesson taught `DENY` as a Unity Catalog statement that
 * "always wins". It is not: the SQL `DENY` statement applies only to the legacy
 * `hive_metastore` catalog, and Unity Catalog's privilege model is grant-only.
 * Card ids `example-grants` and `mistake-revoke-deny` were kept and rewritten.
 * Facts: research/verify-platform-governance.md §7, §10–§12.
 */
export const accessControlLesson: Lesson = {
  id: 'access-control',
  title: 'GRANT, REVOKE, DENY & the privilege hierarchy',
  summary:
    'Which system governs what, who can hold and hand out privileges, how grants inherit — and why Unity Catalog has no DENY.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'The intern and the salary table',
      body: 'A new intern, added to the `analytics` group on day one, runs `SELECT * FROM hr.payroll.salaries`, and the query *works*. Months ago someone granted the group `SELECT` on the whole `hr` catalog “temporarily”. That grant covers every table in the catalog, including tables created later.\n\nThe obvious fix, “deny that one table”, does not exist in Unity Catalog. Access control here means knowing **where** a grant lands, what it covers below it, and how to design grants so exclusions are never needed.',
      atWork:
        '“Who can read this table, and why?” should always be answerable. Inheritance is usually the surprising part of the answer.',
    },
    {
      id: 'concept-scopes',
      type: 'concept',
      title: 'Three systems, three kinds of object',
      body: 'Databricks has three permission systems, and exam questions often hinge on picking the right one:\n\n• **Workspace access control lists (ACLs)** govern workspace objects: notebooks, folders, clusters, jobs, pipelines, SQL warehouses, dashboards. ACLs have levels such as *CAN READ*, *CAN RUN*, *CAN EDIT* and *CAN MANAGE*, set from each object’s **Permissions** dialog.\n• **Account-level roles** govern identities and administration: who is an account admin, who manages a service principal.\n• **Unity Catalog privileges** govern data and AI assets: catalogs, schemas, tables, views, volumes, functions, models. Privileges are set with `GRANT`/`REVOKE` or in **Catalog Explorer**.\n\nBeing able to run a notebook (an ACL) does not let that notebook read a table (a privilege).',
      takeaways: [
        'Workspace objects → ACLs. Identities and admin → account roles. Data → Unity Catalog privileges.',
        'GRANT/REVOKE apply to Unity Catalog securables only.',
      ],
    },
    {
      id: 'analogy-keycards',
      type: 'analogy',
      title: 'Keycards for a building',
      body: 'Office access works in levels: a card for the **building**, a **floor**, or a single **room**. Building-level access opens every floor and room inside, including rooms built next year. To reach a room, you also need to get through the building and floor doors.\n\nUnity Catalog privileges work the same way. A grant on a **catalog** covers its schemas and their tables, now and in future. To use a table, a principal also needs `USE CATALOG` and `USE SCHEMA`: the doors on the way.',
      mapping: [
        { from: 'Building card', to: 'Privilege granted on a catalog' },
        { from: 'Floor card', to: 'Privilege granted on a schema' },
        { from: 'Room card', to: 'Privilege granted on one table, view or volume' },
        { from: 'Being let through the lobby and floor doors', to: '`USE CATALOG` and `USE SCHEMA`' },
      ],
    },
    {
      id: 'concept-hierarchy',
      type: 'concept',
      title: 'The securable hierarchy and inheritance',
      body: 'Securables nest: **metastore → catalog → schema → table / view / volume / function / model**. A privilege granted on a container applies to everything inside it, **including objects created after the grant**. `GRANT SELECT ON SCHEMA sales.reporting` lets the grantee read every current and future table and view in that schema.\n\nReaching an object also needs the path privileges: **`USE CATALOG`** on the catalog and **`USE SCHEMA`** on the schema. These two privileges give no data access by themselves; they only open the path.',
      takeaways: [
        'Grants inherit downward and cover future objects.',
        '`USE CATALOG` + `USE SCHEMA` + the object privilege are all required.',
        'Grant at the level that matches the intent, no broader.',
      ],
    },
    {
      id: 'diagram-hierarchy',
      type: 'diagram',
      title: 'Where a grant lands, everything below inherits',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Metastore', sublabel: 'one per region; metastore admin manages it', tone: 'neutral' },
          { label: 'Catalog', sublabel: 'GRANT here → every schema and object below', tone: 'brand' },
          { label: 'Schema', sublabel: 'GRANT here → every table, view, volume below', tone: 'accent' },
          { label: 'Table / view / volume / function', sublabel: 'the most precise grant', tone: 'good' },
        ],
      },
      caption: 'Inheritance only flows downward. A grant can be narrowed by granting lower, never by blocking lower.',
    },
    {
      id: 'concept-privileges',
      type: 'concept',
      title: 'The privileges worth knowing',
      body: '• **`USE CATALOG`, `USE SCHEMA`**: traverse the containers.\n• **`SELECT`**: read a table or view.\n• **`MODIFY`**: write to a table: `INSERT`, `UPDATE`, `DELETE`, `MERGE`. One privilege covers all writes.\n• **`CREATE SCHEMA`, `CREATE TABLE`, `CREATE VOLUME`, `CREATE FUNCTION`, `CREATE MATERIALIZED VIEW`**: create objects in a container.\n• **`READ VOLUME`, `WRITE VOLUME`**: files in a volume.\n• **`EXECUTE`**: call a function.\n• **`READ FILES`, `WRITE FILES`, `CREATE EXTERNAL TABLE`**: on an external location.\n• **`ALL PRIVILEGES`**: every applicable privilege, now and future, except `MANAGE` and a few external-access ones.',
      takeaways: [
        'Writes are `MODIFY`, not separate INSERT/UPDATE/DELETE privileges.',
        'Volumes use `READ VOLUME`/`WRITE VOLUME`, not `SELECT`.',
        '`ALL PRIVILEGES` does not include `MANAGE`.',
      ],
    },
    {
      id: 'concept-browse-manage',
      type: 'concept',
      title: 'BROWSE and MANAGE: seeing vs administering',
      body: '**`BROWSE`** lets a principal see an object’s **metadata** (name, columns, comments, lineage) in Catalog Explorer and search, without `USE CATALOG` and without reading data. Granted on a catalog, `BROWSE` makes the contents discoverable, so people can find a dataset and then request access.\n\n**`MANAGE`** lets a principal administer an object without owning it: grant and revoke privileges on it, rename it, drop it, transfer its ownership. `MANAGE` does **not** grant read access. A holder of only `MANAGE` still needs `SELECT`, though they can grant it to themselves. `MANAGE` on a catalog or schema applies to its children.',
      takeaways: [
        '`BROWSE` = discover metadata, no data access.',
        '`MANAGE` = administer permissions/lifecycle; not automatically read access.',
      ],
    },
    {
      id: 'concept-ownership',
      type: 'concept',
      title: 'Owners, and who can grant',
      body: 'Every securable has exactly one **owner**, by default the principal that created it. The owner holds all privileges on the object and can grant them to others.\n\nThree kinds of principal can grant and revoke privileges on an object:\n\n• the object’s **owner** (or the owner of a containing catalog or schema),\n• a principal with **`MANAGE`** on the object,\n• a **metastore admin**.\n\nOwnership moves with `ALTER … OWNER TO`. Production objects should be owned by a **group** or service principal, not a person who might leave.',
      takeaways: [
        'Grantors: owner, holder of `MANAGE`, metastore admin.',
        '`ALTER TABLE t OWNER TO data_platform` transfers ownership.',
        'Make groups owners of production objects.',
      ],
    },
    {
      id: 'concept-principals',
      type: 'concept',
      title: 'Principals: who receives access',
      body: 'A **principal** is an identity that can hold privileges. Three kinds:\n\n• **Users**: people, identified by email.\n• **Groups**: collections of users, service principals and other groups. Grant to groups and manage membership, so access follows team changes without new SQL.\n• **Service principals**: non-human identities for automation (next card).\n\nUnity Catalog grants go to **account-level** principals. Account-level principals are managed once in the account console and assigned to workspaces (**identity federation**). Old *workspace-local* groups cannot receive Unity Catalog privileges.',
      takeaways: [
        'Grant to **groups**, not individuals.',
        'Unity Catalog uses account-level users, groups and service principals.',
      ],
    },
    {
      id: 'concept-service-principals',
      type: 'concept',
      title: 'Service principals: identities for automation',
      body: 'A **service principal** is an **API-only identity** for jobs, scripts and CI/CD. A service principal cannot log in to the UI; it authenticates with OAuth or tokens. Service principals are granted privileges and added to groups exactly like users.\n\nWhy it matters: a production job that runs as a person breaks when that person leaves, and silently has all of that person’s access. A job set to **Run as** a service principal has a stable identity with exactly the privileges it was given.\n\nTwo roles govern a service principal itself. **Service Principal Manager** manages the service principal’s roles (the creator gets this role). **Service Principal User** may **run jobs as** the service principal. A manager does not automatically have the user role.',
      takeaways: [
        'Service principal = API-only identity; never a human login.',
        'Production jobs should run as a service principal.',
        '“Run as” a service principal requires the **Service Principal User** role.',
      ],
    },
    {
      id: 'concept-admin-roles',
      type: 'concept',
      title: 'The three admin roles',
      body: '• **Account admin**: the whole Databricks account. Creates workspaces and metastores, manages users, groups and service principals, and assigns the other admin roles. Works in the **account console**.\n• **Workspace admin**: one workspace. Manages user access, compute, entitlements and settings. Members of the workspace’s `admins` group.\n• **Metastore admin**: optional, Unity Catalog-specific. Can manage privileges and ownership on any securable in the metastore.\n\nA workspace admin cannot automatically read Unity Catalog data: workspace administration and data privileges are separate systems.',
      takeaways: [
        'Account admin → account; workspace admin → one workspace; metastore admin → Unity Catalog securables.',
        'Admin of a workspace ≠ reader of its data.',
      ],
    },
    {
      id: 'example-grants',
      type: 'example',
      title: 'GRANT, REVOKE and SHOW GRANTS in Unity Catalog',
      intro:
        'Everything here can also be done in **Catalog Explorer** (the UI for browsing and administering everything Unity Catalog governs), on each object’s **Permissions** tab:',
      code: {
        language: 'sql',
        content:
          "-- Read access to one schema, including future tables\nGRANT USE CATALOG ON CATALOG sales TO `analysts`;\nGRANT USE SCHEMA, SELECT ON SCHEMA sales.reporting TO `analysts`;\n\n-- A pipeline's service principal may write one table\nGRANT MODIFY ON TABLE sales.core.orders TO `etl-prod-sp`;\n\n-- Discoverable but not readable\nGRANT BROWSE ON CATALOG sales TO `account users`;\n\nREVOKE SELECT ON SCHEMA sales.reporting FROM `analysts`;\n\nALTER SCHEMA sales.reporting OWNER TO `sales_data_owners`;\n\nSHOW GRANTS ON SCHEMA sales.reporting;      -- who has what here\nSHOW GRANTS `analysts` ON CATALOG sales;    -- one principal",
      },
      explanation:
        '`REVOKE` removes a grant **at the level where it was made**. It cannot carve an exception out of a grant inherited from higher up, and Unity Catalog has no `DENY` statement to create an exception either.',
    },
    {
      id: 'tf-inherit',
      type: 'truefalse',
      statement:
        'A table created next month in a schema will automatically be readable by a group that was granted `USE CATALOG`, `USE SCHEMA` and `SELECT` on that schema today.',
      answer: true,
      explanation:
        'Privileges granted on a catalog or schema apply to all **current and future** objects inside it. This automatic coverage is inheritance’s convenience and its risk. The risk is why sensitive tables belong in their own tightly granted schema.',
    },
    {
      id: 'concept-no-deny',
      type: 'concept',
      title: 'Unity Catalog has no DENY',
      body: 'Unity Catalog privileges are **additive**. A principal’s access is the union of everything granted to it and its groups, at every level above the object. There is no negative grant. `DENY SELECT ON TABLE …` on a Unity Catalog object fails: the SQL `DENY` statement applies **only to the legacy `hive_metastore` catalog**.\n\nSo “everyone in `analysts` except this table” is solved by **design**, not by blocking:\n\n• grant at a narrower level (schema or table, not catalog);\n• move sensitive tables into their own schema or catalog;\n• hide rows or columns with row filters and column masks;\n• use an **ABAC** (attribute-based access control) policy: a tag-driven rule taught in the next lesson, which can target `account users EXCEPT some_group`.\n\nABAC **DENY policies** exist in Beta, but deny only `MANAGE ACCESS CONTROL`, never `SELECT` or `MODIFY`.',
      takeaways: [
        'Unity Catalog: grant-only. The `DENY` statement is `hive_metastore`-only.',
        'Exclude by granting narrowly or restructuring, not by denying.',
      ],
    },
    {
      id: 'diagram-deny',
      type: 'diagram',
      title: 'Where DENY exists',
      spec: {
        kind: 'compare',
        left: {
          label: 'Unity Catalog',
          sublabel: 'current governance',
          tone: 'brand',
          items: [
            '`GRANT` and `REVOKE` only',
            'Access = union of all grants (additive)',
            'Exclude via narrow grants, separate schemas, filters/masks, ABAC `EXCEPT`',
            '`DENY SELECT …` → not supported',
          ],
        },
        right: {
          label: 'Legacy hive_metastore',
          sublabel: 'table access control lists',
          tone: 'neutral',
          items: [
            '`GRANT`, `REVOKE` **and `DENY`**',
            'DENY overrides any explicit or inherited grant',
            'Undo a DENY with `REVOKE` of the same privilege',
            'Deprecated; migrate to Unity Catalog',
          ],
        },
      },
      caption:
        'The exam outline still says “GRANT, REVOKE, and DENY”. Know that DENY belongs to the legacy Hive metastore, and how to get the same effect in Unity Catalog.',
    },
    {
      id: 'example-hms-deny',
      type: 'example',
      title: 'DENY in the legacy Hive metastore',
      intro: 'For recognition only. This code runs against `hive_metastore` objects, never Unity Catalog ones:',
      code: {
        language: 'sql',
        content:
          "GRANT SELECT ON SCHEMA hive_metastore.hr TO `analysts`;\nDENY SELECT ON TABLE hive_metastore.hr.salaries TO `analysts`;\n-- analysts read every hr table except salaries: DENY beats the inherited GRANT\n\nREVOKE SELECT ON TABLE hive_metastore.hr.salaries FROM `analysts`;\n-- removes the DENY; the schema-level GRANT applies again",
      },
      explanation:
        'In legacy table access control, a deny beats any explicit or implicit grant, and `REVOKE` of the same privilege undoes the deny. The same `DENY` on `hr.payroll.salaries` in a Unity Catalog catalog is rejected as unsupported.',
    },
    {
      id: 'mistake-revoke-deny',
      type: 'mistake',
      title: 'REVOKE vs DENY confusion',
      myth: '“The group inherited SELECT from the catalog, so I’ll REVOKE SELECT on the salaries table — or DENY it — to block them.”',
      reality:
        'In Unity Catalog neither works. A table-level `REVOKE` removes nothing, because the grant lives on the catalog, so the inherited access still applies. `DENY` is not supported on Unity Catalog objects at all.\n\nChange the grant instead: revoke the catalog-level `SELECT`, grant `SELECT` on the schemas the group should read, and keep `salaries` in a schema the group is not granted. If the table must stay where it is, protect it with a row filter, column mask or ABAC policy.',
    },
    {
      id: 'tf-deny',
      type: 'truefalse',
      statement:
        'In Unity Catalog, `DENY SELECT ON TABLE` blocks a group from one table even when the group inherits `SELECT` from the table’s schema.',
      answer: false,
      explanation:
        'Unity Catalog does not support the `DENY` statement. Unity Catalog privileges are additive, granted with `GRANT` and removed with `REVOKE`. `DENY` applies only to the legacy `hive_metastore` catalog. In Unity Catalog, exclude a table by granting at a narrower level or moving it to a separately granted schema.',
    },
    {
      id: 'mcq-grants',
      type: 'mcq',
      question:
        'The analytics group needs to query every current and future table in the schema `sales.reporting`, and nothing else in the `sales` catalog. Which grant set is correct?',
      options: [
        { id: 'a', text: '`GRANT SELECT ON CATALOG sales TO analytics` — simplest, and it covers the schema too.' },
        { id: 'b', text: '`GRANT USE CATALOG ON CATALOG sales` and `GRANT USE SCHEMA, SELECT ON SCHEMA sales.reporting`, both to the `analytics` group.' },
        { id: 'c', text: '`GRANT SELECT` on each existing table in `sales.reporting` to each analyst individually.' },
        { id: 'd', text: 'Make the `analytics` group the owner of `sales.reporting`.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: 'Catalog-level `SELECT` covers every schema in the catalog, current and future, which is far more than asked. The grant also lacks `USE CATALOG`/`USE SCHEMA`.',
        b: '`USE` privileges open the path; schema-level `SELECT` covers current and future tables in that schema only. Both grants go to a group.',
        c: 'Misses future tables and future analysts, and turns every staffing change into SQL.',
        d: 'Ownership grants full control, including dropping and re-granting, which is far more than querying.',
      },
      explanation:
        'Grant at the level that matches the requirement. “Everything in this schema” means `SELECT` on the schema, which inherits to current and future tables. Add `USE CATALOG` and `USE SCHEMA` to reach the schema. Grant to the **group**, so membership changes need no new grants.',
      examObjective:
        'Configure access controls using the UI and SQL by applying GRANT, REVOKE, and DENY privileges to principals (users, groups, and service principals) at appropriate levels of the security hierarchy.',
    },
    {
      id: 'mcq-deny',
      type: 'mcq',
      question:
        'In a Unity Catalog catalog `hr`, the `analysts` group holds `USE CATALOG` and `SELECT` on the catalog, and `USE SCHEMA` on `hr.payroll`. Analysts must keep reading every `hr` table except `hr.payroll.salaries`. What achieves this?',
      options: [
        { id: 'a', text: '`DENY SELECT ON TABLE hr.payroll.salaries TO analysts`' },
        { id: 'b', text: '`REVOKE SELECT ON TABLE hr.payroll.salaries FROM analysts`' },
        { id: 'c', text: 'Revoke `SELECT` on the catalog, then grant `SELECT` on the schemas analysts should read, keeping `salaries` in a schema that is not granted to them.' },
        { id: 'd', text: 'Revoke `USE CATALOG` on `hr` from `analysts`.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: '`DENY` is not supported in Unity Catalog. It exists only for the legacy `hive_metastore` catalog.',
        b: 'There is no table-level grant to revoke; the access is inherited from the catalog, so it remains.',
        c: 'Unity Catalog access is additive, so exceptions are created by granting more narrowly and placing sensitive tables where the broad grant does not reach.',
        d: 'Revoking `USE CATALOG` blocks every table in `hr`, not just `salaries`.',
      },
      explanation:
        'Unity Catalog privileges are grant-only and inherit downward. No negative grant overrides inheritance, and a `REVOKE` must target the level where the grant was made. To exclude one table, replace the broad catalog grant with narrower schema- or table-level grants. `DENY`, which does override inherited grants, works only on legacy `hive_metastore` objects.',
      examObjective:
        'Configure access controls using the UI and SQL by applying GRANT, REVOKE, and DENY privileges to principals (users, groups, and service principals) at appropriate levels of the security hierarchy.',
    },
    {
      id: 'mcq-service-principal',
      type: 'mcq',
      question:
        'A nightly production job currently runs as the engineer who created it. The team wants the job to keep working when people leave and to hold only the privileges the pipeline needs. What should they do?',
      options: [
        { id: 'a', text: 'Set the job to run as a service principal that has been granted only the required Unity Catalog privileges.' },
        { id: 'b', text: 'Add the job’s notebook to the `admins` group so it always has access.' },
        { id: 'c', text: 'Store the engineer’s personal access token in the job and rotate it yearly.' },
        { id: 'd', text: 'Grant the engineer `ALL PRIVILEGES` on the metastore so the job never fails on permissions.' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'A service principal is a stable, API-only identity; the job runs with exactly the privileges granted to it. Setting “Run as” requires the Service Principal User role on that service principal.',
        b: 'Notebooks are not principals and cannot join groups; `admins` is also far too broad.',
        c: 'A personal access token is still tied to a person, and it carries all of that person’s access.',
        d: 'This grant maximizes the blast radius, and the job still breaks when the engineer leaves.',
      },
      explanation:
        'Automation should run as a **service principal**: an API-only identity that does not leave the company and holds only the privileges granted to it. To set a job to run as a service principal, a user needs the **Service Principal User** role on it.',
      examObjective:
        'Configure access controls using the UI and SQL by applying GRANT, REVOKE, and DENY privileges to principals (users, groups, and service principals) at appropriate levels of the security hierarchy.',
    },
    {
      id: 'flash-privileges',
      type: 'flashcard',
      front: 'Which Unity Catalog privileges does a group need to **insert rows** into `main.sales.orders`?',
      back: '`USE CATALOG` on `main`, `USE SCHEMA` on `main.sales`, and **`MODIFY`** on the table (or its schema/catalog). `MODIFY` covers INSERT, UPDATE, DELETE and MERGE.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now hand out keys deliberately',
      points: [
        'Workspace objects → **ACLs**; identities/admin → **account roles**; data → **Unity Catalog privileges**.',
        'Hierarchy: metastore → catalog → schema → object; grants inherit down and cover future objects.',
        '`USE CATALOG` + `USE SCHEMA` + the object privilege; writes are **`MODIFY`**.',
        '`BROWSE` = see metadata; `MANAGE` = administer, not read; `ALL PRIVILEGES` excludes `MANAGE`.',
        'Grantors: owner, `MANAGE` holder, metastore admin. `ALTER … OWNER TO` moves ownership.',
        'Grant to account-level **groups**; run automation as **service principals** (Service Principal User role to run as one).',
        'Unity Catalog is grant-only; **`DENY` is legacy `hive_metastore` only**. Exclude by narrow grants and structure.',
      ],
      closing: 'Table-level grants are all-or-nothing. Next: showing different **rows and columns** of the same table to different people. 🎭',
    },
  ],
}
