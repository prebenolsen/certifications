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
  title: 'GRANT, REVOKE, DENY and the privilege hierarchy',
  summary:
    'Which permission system governs what, who can hold and grant privileges, how grants inherit, and how to exclude a table in Unity Catalog, which has no DENY statement.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'One broad grant exposes the salary table',
      body: 'A new intern, added to the `analytics` group on day one, runs `SELECT * FROM hr.payroll.salaries`, and the query returns every salary. Months ago, someone gave the group read access to the whole `hr` catalog “temporarily”. That access covers every table in the catalog, including tables created later.\n\nDenying the group access to that one table is not possible: Unity Catalog has no `DENY` statement. The fix is to replace the catalog-wide grant with narrower ones. This lesson covers what a grant at each level gives access to, and how to keep one table out of reach.',
      atWork:
        'When checking who can read a table, look at the grants on its schema and catalog too. Access often comes from there.',
    },
    {
      id: 'concept-scopes',
      type: 'concept',
      title: 'Three permission systems, and what each one governs',
      body: 'Databricks has three permission systems, and exam questions can depend on picking the right one:\n\n• **Workspace access control lists (ACLs)** govern workspace objects: notebooks, folders, clusters, jobs, pipelines, SQL warehouses, dashboards. ACLs have levels such as *CAN READ*, *CAN RUN*, *CAN EDIT* and *CAN MANAGE*, set from each object’s **Permissions** dialog.\n• **Account-level roles** govern identities and administration: for example, who is an account admin and who manages a service principal (an identity for automation).\n• **Unity Catalog privileges** govern data and AI assets: catalogs, schemas, tables, views, volumes, functions, models. Privileges are set with `GRANT` and `REVOKE` or in **Catalog Explorer**.\n\nThe systems are separate. A user with *CAN RUN* on a notebook still needs the `SELECT` privilege on every table the notebook reads.',
      takeaways: [
        'ACLs govern workspace objects, account-level roles govern identities and administration, and Unity Catalog privileges govern data.',
        '`GRANT` and `REVOKE` work on data objects, not on notebooks, jobs or clusters.',
      ],
    },
    {
      id: 'analogy-keycards',
      type: 'analogy',
      title: 'Privileges work like keycards in an office building',
      body: 'A keycard can open one **room**, every room on a **floor**, or every room in the **building**. A card for every room in the building also opens rooms added next year. Access through the lobby door and the floor doors is given separately. Without it, nobody reaches the room, whatever their card opens.\n\nUnity Catalog privileges work the same way. `SELECT` can be granted on one table, on a schema or on a catalog, and a catalog grant also covers future tables. Reading a table also requires `USE CATALOG` and `USE SCHEMA`, which correspond to the lobby door and the floor door.',
      mapping: [
        { from: 'Card for every room in the building', to: 'Privilege granted on a catalog' },
        { from: 'Card for every room on one floor', to: 'Privilege granted on a schema' },
        { from: 'Card for one room', to: 'Privilege granted on one table, view or volume' },
        { from: 'Access through the lobby door and the floor door', to: '`USE CATALOG` and `USE SCHEMA`' },
      ],
    },
    {
      id: 'concept-hierarchy',
      type: 'concept',
      title: 'Grants on a catalog or schema inherit downward',
      body: 'A **securable** is an object that privileges can be granted on. Securables are nested: a metastore holds catalogs, a catalog holds schemas, and a schema holds tables, views, volumes, functions and models.\n\nA privilege granted on a catalog or schema applies to everything inside it, **including objects created after the grant**. `SELECT` on the schema `sales.reporting` covers every current and future table and view in that schema. Grants on the metastore control actions such as creating catalogs, and do not give access to the data below.\n\nUsing an object also requires **`USE CATALOG`** on its catalog and **`USE SCHEMA`** on its schema. These two privileges give no access to data by themselves.',
      takeaways: [
        'Grants on a catalog or schema inherit downward and cover future objects.',
        'Reading a table requires `USE CATALOG`, `USE SCHEMA` and `SELECT`.',
        'Grant at the lowest level that covers what the group needs.',
      ],
    },
    {
      id: 'diagram-hierarchy',
      type: 'diagram',
      title: 'What a grant covers at each level',
      spec: {
        kind: 'layers',
        layers: [
          { label: 'Metastore', sublabel: 'grants here allow actions such as creating catalogs; no data access below', tone: 'neutral' },
          { label: 'Catalog', sublabel: 'a grant here covers every schema and object in the catalog', tone: 'brand' },
          { label: 'Schema', sublabel: 'a grant here covers every table, view and volume in the schema', tone: 'accent' },
          { label: 'Table / view / volume / function', sublabel: 'a grant here covers this one object', tone: 'good' },
        ],
      },
      caption: 'Inherited access cannot be blocked at a lower level. To give less access, remove the broad grant and grant at a lower level.',
    },
    {
      id: 'concept-privileges',
      type: 'concept',
      title: 'The privileges worth knowing',
      body: '• **`USE CATALOG`, `USE SCHEMA`**: required to use anything inside the catalog or schema.\n• **`SELECT`**: read a table or view.\n• **`MODIFY`**: insert, update and delete rows in a table. Writers also need `SELECT` on the table.\n• **`CREATE SCHEMA`, `CREATE TABLE`, `CREATE VOLUME`, `CREATE FUNCTION`, `CREATE MATERIALIZED VIEW`**: create objects in a container.\n• **`READ VOLUME`, `WRITE VOLUME`**: read or write the files in a volume.\n• **`EXECUTE`**: call a function.\n• **`READ FILES`, `WRITE FILES`, `CREATE EXTERNAL TABLE`**: granted on an external location, for direct file access and for creating external tables.\n• **`ALL PRIVILEGES`**: every privilege that applies to the object, except `MANAGE` and a few special ones.',
      takeaways: [
        '`MODIFY` covers `INSERT`, `UPDATE`, `DELETE` and `MERGE`, and is used together with `SELECT`.',
        'Volumes use `READ VOLUME` and `WRITE VOLUME`, not `SELECT`.',
        '`ALL PRIVILEGES` does not include `MANAGE`.',
      ],
    },
    {
      id: 'concept-browse-manage',
      type: 'concept',
      title: 'BROWSE shows metadata, MANAGE administers objects',
      body: '**`BROWSE`** lets a principal see an object’s **metadata** (name, columns, comments, lineage) in Catalog Explorer and search, without `USE CATALOG` and without reading data. With `BROWSE` on a catalog, people can find a dataset and then request access to it.\n\n**`MANAGE`** lets a principal administer an object without owning it: grant and revoke privileges on it, rename it, drop it, transfer its ownership. `MANAGE` does **not** include read access. A principal with only `MANAGE` cannot query the table, but can grant `SELECT` to itself. `MANAGE` on a catalog or schema also applies to every object inside it.',
      takeaways: [
        '`BROWSE` gives access to metadata, not to data.',
        '`MANAGE` lets a principal grant privileges on, rename and drop an object. `MANAGE` does not include `SELECT`.',
      ],
    },
    {
      id: 'concept-ownership',
      type: 'concept',
      title: 'Who can grant: owners, MANAGE holders, metastore admins',
      body: 'Every securable has exactly one **owner**, by default the principal that created it. The owner holds all privileges on the object and can grant them to others.\n\nThree kinds of principal can grant and revoke privileges on an object:\n\n• the object’s **owner** (or the owner of a containing catalog or schema),\n• a principal with **`MANAGE`** on the object,\n• a **metastore admin** (explained later in this lesson).\n\n`ALTER … OWNER TO` transfers ownership. Make a **group** or a service principal the owner of production objects, so that ownership does not depend on one employee.',
      takeaways: [
        'The owner, a holder of `MANAGE` and a metastore admin can grant privileges on an object.',
        '`ALTER TABLE t OWNER TO data_platform` transfers ownership.',
        'Production objects should be owned by a group or a service principal, not a person.',
      ],
    },
    {
      id: 'concept-principals',
      type: 'concept',
      title: 'Principals: users, groups and service principals',
      body: 'A **principal** is an identity that can hold privileges. There are three kinds:\n\n• **Users**: people, identified by email.\n• **Groups**: collections of users, service principals and other groups. Grant privileges to groups. When someone joins or leaves a team, only the group’s membership changes, not the grants.\n• **Service principals**: non-human identities for automation (next card).\n\nUnity Catalog privileges can be granted only to **account-level** principals. Account-level principals are managed once in the account console and assigned to workspaces, a setup called **identity federation**. Older *workspace-local* groups, which exist in a single workspace, cannot receive Unity Catalog privileges.',
      takeaways: [
        'Grant to **groups**, not individuals.',
        'Unity Catalog uses account-level users, groups and service principals.',
      ],
    },
    {
      id: 'concept-service-principals',
      type: 'concept',
      title: 'Service principals: identities for automation',
      body: 'A **service principal** is an **API-only identity** for jobs, scripts and CI/CD. A service principal cannot log in to the UI; it authenticates with OAuth or tokens. Service principals are granted privileges and added to groups in the same way as users.\n\nA production job that runs as a person has all of that person’s access, and the job breaks when that person leaves. A job set to **Run as** a service principal has only the privileges granted to the service principal, and does not depend on one employee.\n\nTwo roles govern a service principal itself. A **Service Principal Manager** decides who holds roles on the service principal. The creator gets this role. A **Service Principal User** may **run jobs as** the service principal. The manager role does not include the user role.',
      takeaways: [
        'A service principal is an API-only identity and cannot log in to the UI.',
        'Production jobs should run as a service principal.',
        'Setting a job to run as a service principal requires the **Service Principal User** role on that service principal.',
      ],
    },
    {
      id: 'concept-admin-roles',
      type: 'concept',
      title: 'The three admin roles',
      body: '• **Account admin**: administers the whole Databricks account. Creates workspaces and metastores, manages users, groups and service principals, and assigns the other admin roles. Works in the **account console**.\n• **Workspace admin**: administers one workspace. Manages its users, compute and settings. Workspace admins are the members of the workspace’s `admins` group.\n• **Metastore admin**: an optional role for Unity Catalog. Can manage privileges and ownership on any securable in the metastore.\n\nA workspace admin cannot read Unity Catalog data by default and needs `SELECT` like any other user. Workspace admins do own the auto-created workspace catalog by default, so they can grant themselves access to the data in that catalog.',
      takeaways: [
        'An account admin administers the account, a workspace admin one workspace, and a metastore admin the objects in Unity Catalog.',
        'Being a workspace admin does not by itself give read access to data.',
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
          "-- Read access to one schema, including future tables\nGRANT USE CATALOG ON CATALOG sales TO `analysts`;\nGRANT USE SCHEMA, SELECT ON SCHEMA sales.reporting TO `analysts`;\n\n-- A pipeline's service principal may read and write one table\n-- (a service principal is named by its application ID)\nGRANT USE CATALOG ON CATALOG sales TO `<etl-sp-application-id>`;\nGRANT USE SCHEMA ON SCHEMA sales.core TO `<etl-sp-application-id>`;\nGRANT SELECT, MODIFY ON TABLE sales.core.orders TO `<etl-sp-application-id>`;\n\n-- Everyone can find the tables but not read them\n-- (`account users` is the built-in group of all users in the account)\nGRANT BROWSE ON CATALOG sales TO `account users`;\n\nREVOKE SELECT ON SCHEMA sales.reporting FROM `analysts`;\n\nALTER SCHEMA sales.reporting OWNER TO `sales_data_owners`;\n\nSHOW GRANTS ON SCHEMA sales.reporting;      -- who has what here\nSHOW GRANTS `analysts` ON CATALOG sales;    -- one principal",
      },
      explanation:
        '`REVOKE` removes a grant **at the level where it was made**. A `REVOKE` on a table therefore does not affect access inherited from the schema or catalog. To end inherited access, revoke the grant on the schema or catalog itself.',
    },
    {
      id: 'tf-inherit',
      type: 'truefalse',
      statement:
        'A table created next month in a schema will automatically be readable by a group that today holds `USE CATALOG` on the catalog, and `USE SCHEMA` and `SELECT` on the schema.',
      answer: true,
      explanation:
        'Privileges granted on a catalog or schema apply to all **current and future** objects inside it. The group can read the new table without a new grant. For the same reason, keep sensitive tables in a separate schema with few grants.',
    },
    {
      id: 'concept-no-deny',
      type: 'concept',
      title: 'Unity Catalog has no DENY statement',
      body: 'Unity Catalog privileges are **additive**. A principal’s access is the union of everything granted to it and its groups, on the object itself and on the schema and catalog above it. No grant can take access away. `DENY SELECT ON TABLE …` on a Unity Catalog object fails: the SQL `DENY` statement applies **only to the legacy `hive_metastore` catalog**.\n\nTo let `analysts` read everything except one table:\n\n• Grant on schemas or tables instead of the whole catalog.\n• Move sensitive tables into their own schema or catalog.\n\nIf the group may query a table but not see all of its data, use a row filter, a column mask or an **ABAC** policy. ABAC (attribute-based access control) applies filters and masks based on tags. The next lesson covers all three.',
      takeaways: [
        'The `DENY` statement works only on the legacy `hive_metastore` catalog.',
        'In Unity Catalog, exclude a table by granting at a lower level or by moving the table to a separate schema.',
      ],
    },
    {
      id: 'diagram-deny',
      type: 'diagram',
      title: 'DENY works only in the legacy Hive metastore',
      spec: {
        kind: 'compare',
        left: {
          label: 'Unity Catalog',
          sublabel: 'current governance',
          tone: 'brand',
          items: [
            '`GRANT` and `REVOKE` only',
            'Access is the sum of all grants',
            'Exclude a table with narrower grants or a separate schema',
            '`DENY SELECT …` is not supported',
          ],
        },
        right: {
          label: 'Legacy hive_metastore',
          sublabel: 'table access control lists',
          tone: 'neutral',
          items: [
            '`GRANT`, `REVOKE` **and `DENY`**',
            '`DENY` overrides any direct or inherited grant',
            '`REVOKE` of the same privilege removes a `DENY`',
            'Deprecated; Databricks advises migrating to Unity Catalog',
          ],
        },
      },
      caption:
        'The exam outline still says “GRANT, REVOKE, and DENY”. Know that `DENY` belongs to the legacy Hive metastore, and how to exclude a table in Unity Catalog without it.',
    },
    {
      id: 'example-hms-deny',
      type: 'example',
      title: 'DENY in the legacy Hive metastore',
      intro: 'You only need to recognize this code. It works on `hive_metastore` objects, not on Unity Catalog objects. `USAGE` is the legacy counterpart of `USE SCHEMA`:',
      code: {
        language: 'sql',
        content:
          "GRANT USAGE, SELECT ON SCHEMA hive_metastore.hr TO `analysts`;\nDENY SELECT ON TABLE hive_metastore.hr.salaries TO `analysts`;\n-- analysts read every hr table except salaries: DENY beats the inherited GRANT\n\nREVOKE SELECT ON TABLE hive_metastore.hr.salaries FROM `analysts`;\n-- removes the DENY; the schema-level GRANT applies again",
      },
      explanation:
        'In the legacy Hive metastore, `DENY` overrides every grant of the same privilege, direct or inherited. `REVOKE` of that privilege removes the `DENY`. In Unity Catalog, a `DENY` statement fails because it is not supported.',
    },
    {
      id: 'mistake-revoke-deny',
      type: 'mistake',
      title: 'Trying to block one table with REVOKE or DENY',
      myth: '“The group inherited SELECT from the catalog, so I’ll block them with a REVOKE or a DENY on the salaries table.”',
      reality:
        'Neither works in Unity Catalog. A `REVOKE` on the table changes nothing, because the grant was made on the catalog and the table still inherits it. `DENY` is not supported on Unity Catalog objects.\n\nChange the catalog grant instead:\n\n• Move `salaries` to a schema of its own.\n• Revoke `SELECT` on the catalog.\n• Grant `SELECT` on the schemas the group should read.\n\nIf `salaries` must stay in its current schema, grant `SELECT` on the other tables in that schema one by one.',
    },
    {
      id: 'tf-deny',
      type: 'truefalse',
      statement:
        'In Unity Catalog, `DENY SELECT ON TABLE` blocks a group from one table even when the group inherits `SELECT` from the table’s schema.',
      answer: false,
      explanation:
        'Unity Catalog does not support the `DENY` statement. Unity Catalog privileges are granted with `GRANT` and removed with `REVOKE`. `DENY` applies only to the legacy `hive_metastore` catalog. In Unity Catalog, exclude a table by granting at a narrower level or moving it to a separately granted schema.',
    },
    {
      id: 'mcq-grants',
      type: 'mcq',
      question:
        'The analytics group needs to query every current and future table in the schema `sales.reporting`, and nothing else in the `sales` catalog. Which grant set is correct?',
      options: [
        { id: 'a', text: '`GRANT SELECT ON CATALOG sales TO analytics`, which also covers the schema.' },
        { id: 'b', text: '`GRANT USE CATALOG ON CATALOG sales` and `GRANT USE SCHEMA, SELECT ON SCHEMA sales.reporting`, both to the `analytics` group.' },
        { id: 'c', text: '`GRANT SELECT` on each existing table in `sales.reporting` to each analyst individually.' },
        { id: 'd', text: 'Make the `analytics` group the owner of `sales.reporting`.' },
      ],
      correct: ['b'],
      optionFeedback: {
        a: '`SELECT` on the catalog covers every schema in it, not only `sales.reporting`. The group would also still need `USE CATALOG` and `USE SCHEMA`.',
        b: '`USE CATALOG` and `USE SCHEMA` let the group reach the schema. `SELECT` on the schema covers its current and future tables, and nothing else in the catalog.',
        c: 'These grants miss future tables, and every new analyst would need a new set of grants.',
        d: 'An owner can also drop the schema and grant privileges to others, which is far more than querying.',
      },
      explanation:
        'Grant at the level that matches the requirement. To cover everything in one schema, grant `SELECT` on the schema; current and future tables inherit the grant. The group also needs `USE CATALOG` on the catalog and `USE SCHEMA` on the schema. Grant to the **group**, so that no grants change when people join or leave.',
      examObjective:
        'Configure access controls using the UI and SQL by applying GRANT, REVOKE, and DENY privileges to principals (users, groups, and service principals) at appropriate levels of the security hierarchy.',
    },
    {
      id: 'mcq-deny',
      type: 'mcq',
      question:
        'In a Unity Catalog catalog `hr`, the `analysts` group was granted `USE CATALOG`, `USE SCHEMA` and `SELECT` on the catalog. Analysts must keep reading every `hr` table except `hr.payroll.salaries`. What achieves this?',
      options: [
        { id: 'a', text: '`DENY SELECT ON TABLE hr.payroll.salaries TO analysts`' },
        { id: 'b', text: '`REVOKE SELECT ON TABLE hr.payroll.salaries FROM analysts`' },
        { id: 'c', text: 'Move `salaries` to a new schema, revoke `SELECT` on the catalog, and grant `SELECT` on every other schema.' },
        { id: 'd', text: 'Revoke `USE CATALOG` on `hr` from `analysts`.' },
      ],
      correct: ['c'],
      optionFeedback: {
        a: '`DENY` is not supported in Unity Catalog. It exists only for the legacy `hive_metastore` catalog.',
        b: 'There is no table-level grant to revoke; the access is inherited from the catalog, so it remains.',
        c: 'Without the catalog-level `SELECT`, analysts can read only the schemas where they are granted `SELECT`. The new schema that holds `salaries` is not one of them.',
        d: 'Revoking `USE CATALOG` blocks every table in `hr`, not just `salaries`.',
      },
      explanation:
        'In Unity Catalog, a privilege granted on a catalog is inherited by every table in it, and a table cannot block inherited access. `REVOKE` works only at the level where the grant was made. To exclude one table, replace the catalog grant with grants on schemas or tables that leave the table out. `DENY` overrides inherited grants, but works only on legacy `hive_metastore` objects.',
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
        a: 'A service principal does not belong to a person, and the job gets only the privileges granted to the service principal. Setting “Run as” requires the Service Principal User role on that service principal.',
        b: 'Notebooks are not principals and cannot join groups; `admins` is also far too broad.',
        c: 'A personal access token is still tied to a person, and it carries all of that person’s access.',
        d: 'This grant gives far more access than the job needs, and the job still breaks when the engineer leaves.',
      },
      explanation:
        'Automation should run as a **service principal**: an API-only identity that does not depend on one employee and holds only the privileges granted to it. To set a job to run as a service principal, a user needs the **Service Principal User** role on that service principal.',
      examObjective:
        'Configure access controls using the UI and SQL by applying GRANT, REVOKE, and DENY privileges to principals (users, groups, and service principals) at appropriate levels of the security hierarchy.',
    },
    {
      id: 'flash-privileges',
      type: 'flashcard',
      front: 'Which Unity Catalog privileges does a group need to **insert rows** into `main.sales.orders`?',
      back: '`USE CATALOG` on `main`, `USE SCHEMA` on `main.sales`, and **`MODIFY`** together with `SELECT` on the table. The group can also inherit these privileges from a grant on the schema or catalog.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You now know how to grant and limit access',
      points: [
        '**ACLs** govern workspace objects, **account-level roles** govern identities and administration, and **Unity Catalog privileges** govern data.',
        'Grants on a catalog or schema inherit to everything inside, including future objects.',
        'Reading a table needs `USE CATALOG`, `USE SCHEMA` and `SELECT`. Writing also needs **`MODIFY`**.',
        '`BROWSE` shows metadata. `MANAGE` administers an object without read access. `ALL PRIVILEGES` excludes `MANAGE`.',
        'The owner, a `MANAGE` holder and a metastore admin can grant privileges. `ALTER … OWNER TO` transfers ownership.',
        'Grant to account-level **groups**, and run production jobs as **service principals**. Setting a job to run as a service principal needs the Service Principal User role.',
        '**`DENY` works only on the legacy `hive_metastore`**. In Unity Catalog, exclude a table with narrower grants or a separate schema.',
      ],
      closing: '`SELECT` on a table shows all of its rows and columns. Next: showing different **rows and values** of the same table to different people. 🎭',
    },
  ],
}
