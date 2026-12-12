# Transcript notes — part 5 (lines 429–535)

## Topics covered (in order)
- Apache Spark ecosystem overview (tail end): languages, Spark SQL/DataFrames, Spark Streaming, GraphX, MLlib
- Resilient Distributed Datasets (RDDs) and the RDD API
- PySpark: what it is
- Array functions (explode, flatten, size, array_contains, sort_array, element_at)
- Deduplication and validation logic (dropDuplicates / distinct)
- Timestamp and string functions (year, month, dayofmonth)
- Regular expressions (regexp_extract)
- Dot syntax for nested fields; what a struct is
- explode vs flatten
- count_if vs count
- Spark cache statements (CACHE TABLE, CLEAR CACHE, REFRESH, REFRESH FUNCTION, REFRESH TABLE, UNCACHE TABLE) — exam tip
- What a table is in Databricks; Delta tables; table types (brief, deferred)
- Delta table operations recap (MERGE, UPDATE/DELETE, VACUUM, DESCRIBE HISTORY, OPTIMIZE, Z-ORDER)
- Creating tables from external sources: CSV files and JDBC
- External tables
- Views: temporary views and global temporary views
- CTAS (CREATE TABLE AS SELECT)
- Generated columns
- Table and column comments
- DML statements: COPY INTO, DELETE FROM, INSERT INTO, INSERT OVERWRITE (DIRECTORY), LOAD DATA, MERGE INTO
- SQL commands and logic overview: CASE WHEN, PIVOT/UNPIVOT, joins incl. semi/anti
- PIVOT clause
- CASE expression
- Join types (inner, left, right, full, semi, anti, cross); left-join walkthrough
- DESCRIBE statements (catalog, connection, credential, schema/database, function, location, procedure, provider, query, recipient, share, table, volume) — exam tips
- User-defined functions (SQL UDFs)
- Reading a single file vs a whole directory
- File-format prefixes for querying files directly; Parquet vs CSV
- Structured Streaming triggers: availableNow vs processingTime
- Watermarking and late data
- Streaming output modes: append, update, complete
- Triggered vs continuous pipelines
- Auto Loader: what it is, features, directory listing vs file notification modes, schema inference limitation
- Lab (start): Auto Loader from Amazon S3 — failed initial attempt, then IAM role/policies + Unity Catalog storage credential + external location setup

## Knowledge inventory

### Apache Spark ecosystem (end of overview)
- Spark is the underlying engine and API. API languages: SQL, Python, Scala, Java (R also historically).
- Spark SQL introduces the **DataFrame** data structure, usable via DSLs (domain-specific languages) to work with structured and semi-structured data.
- Spark Streaming: ingest data from many streaming services.
- GraphX: distributed graph processing framework.
- MLlib: machine learning library.

### Resilient Distributed Datasets (RDDs)
- RDDs: described as a DSL to execute parallel operations on an Apache Spark cluster.
- Common RDD API functions: `map`, `flatMap`, `filter`, `distinct`, `reduce`, `count`, `first`, `take`, `countByValue`, `sortBy`, `groupBy`, plus `min`, `max`, etc.
- Purpose: operate on / aggregate large amounts of data in parallel.
- Example shown: load a text file, then `flatMap`, `map`, `reduceByKey` (classic word count):
```python
rdd = sc.textFile("path/to/file.txt")
counts = (rdd.flatMap(lambda line: line.split(" "))
             .map(lambda word: (word, 1))
             .reduceByKey(lambda a, b: a + b))
```

### PySpark
- PySpark = Python API for Apache Spark ("Apache Spark + Python = PySpark"); fast, scalable data processing.
- Built for distributed processing on clusters; works with DataFrames — "like pandas but scalable".
- Supports mixing SQL and Python (e.g., `spark.sql("SELECT ...")` from Python).
- Used for ETL, data cleaning, analytics; runs in Databricks notebooks for batch and streaming.

### Array functions
- Purpose: process nested or repeated values (arrays, structs) common in JSON data.
- `explode` — turns each array element into a separate row.
- `flatten` — removes one level of nesting (array of arrays → array).
- `size` — counts elements in an array.
- `array_contains` — checks whether an array contains a value.
- `sort_array` — sorts array elements.
- `element_at` — gets the nth element (1-based in Spark SQL).
- Use cases: handle nested JSON, normalize semi-structured sources, enable joins/filters/aggregations on individual array values.

### Deduplication and validation
- Full-table dedup: remove exact duplicate rows across all columns — `df.dropDuplicates()` (or `df.distinct()`; SQL `SELECT DISTINCT *`).
- Column-based dedup: keep one row per unique value in specified column(s) — `df.dropDuplicates(["col"])`.
- Useful after merging data from multiple sources or ingesting from raw zones; often used when preparing silver or gold tables (medallion architecture).
```python
df.dropDuplicates()                  # all columns
df.dropDuplicates(["customer_id"])   # one row per customer_id
```

### Timestamp and string functions
- Break timestamps into components for analysis.
- Spark SQL: `SELECT year(ts), month(ts), dayofmonth(ts) FROM sales` — "no different than regular SQL".
- PySpark equivalent:
```python
from pyspark.sql import functions as F
df.select(F.year("ts"), F.month("ts"), F.dayofmonth("ts"))
```

### Regular expressions
- Spark SQL: `regexp_extract(col, pattern, idx)`.
- PySpark: `df.select(F.regexp_extract("col", r"pattern", 1))`.
- Point: same functions available in both Spark SQL and PySpark.

### Dot syntax and structs
- Dot notation accesses nested fields in struct/JSON columns, in SQL and DataFrames: `SELECT address.city, address.zip FROM ...`; PySpark `df.select("address.city", "address.zip")`.
- A **struct** in Spark is a complex column type grouping related fields (e.g., `address` struct with subfields `city`, `zip`); common for nested/JSON data.

### explode vs flatten (contrast)
- `explode`: array or map → multiple rows, one per element; **increases row count**. `explode(array('a','b','c'))` → 3 rows a, b, c.
- `flatten`: removes one level of nesting; **does not generate new rows**; row count unchanged. Use for arrays-within-arrays.
- Instructor claim: "flatten isn't available in standard Spark SQL; usually found in tools that extend Spark for XML/JSON" (see suspect claims — this is wrong).

### count_if vs count
- `count_if(condition)` counts rows where condition is true, e.g. `count_if(age IS NULL)` to count nulls.
- `count(col)` counts non-null values; `count(*)` counts all rows.
- Point: `count_if` gives conditional counting beyond standard `count`.

### Spark cache statements (exam tip)
- Instructor: "On the exam I got at least one question about caching... I think it's specifically REFRESH TABLE." Goal: recognize the right statement from a list.
- `CACHE TABLE` (slide labeled "create table"/"create cache contents"): caches contents of a table or query output with a given storage level in the Spark cache. If a query is cached, a temp view is created for it. Reduces scanning of original files in future queries.
```sql
CACHE TABLE testCache OPTIONS ('storageLevel' 'DISK_ONLY')
  SELECT * FROM testData;
```
- `CLEAR CACHE`: removes entries and associated data from in-memory and/or disk cache for **all** cached tables and views.
- `REFRESH <path>` (refresh cache / refresh resource path): invalidates and refreshes all cached data (and metadata) for all datasets containing the given data source path; path matched by prefix.
```sql
REFRESH "dbfs:/path/to/data";
```
- `REFRESH FUNCTION <name>`: invalidates the cached function entry (class name and resource location). Only works for **permanent** functions.
- `REFRESH TABLE <name>`: invalidates cached entries (data and metadata) for a table/view; cache is repopulated **lazily** when the cached table or query is next executed. (Likely exam question.)
- `UNCACHE TABLE <name>`: removes entries and associated data from in-memory and/or disk cache for a single given table or view.

### Tables in Databricks
- A table: structured dataset stored in a catalog and schema, accessed via the **three-level namespace** (`catalog.schema.table`).
- Default table type in Databricks: **Unity Catalog managed table**.
- Metadata is registered in Unity Catalog; data lives in cloud storage.
- **Delta tables**: Databricks' default table format; cloud storage + ACID transaction log.
  - Operations tracked in the transaction log (Delta log); every change is a new version.
  - Enables **time travel** to view or restore previous versions.
- Common table types: managed, unmanaged, external (covered in depth later in the Unity Catalog section).

### Delta table operations (recap, third time — intentional repetition)
- `MERGE INTO` — upserts: insert/update/delete based on match.
- `UPDATE` / `DELETE` — modify data in place.
- `VACUUM` — clean up old (unreferenced) data files.
- `DESCRIBE HISTORY` — view version log.
- `OPTIMIZE` — compact small files.
- `ZORDER BY` — improve read performance via co-located sorted data ("sorted indexing").

### Creating tables from external sources
- Databricks can ingest from external files and databases to create tables.
- CSV in cloud storage, SQL:
```sql
CREATE TABLE sales_raw
USING CSV
OPTIONS (header "true", inferSchema "true")
LOCATION 's3://bucket/path/';
```
- PySpark:
```python
df = spark.read.format("csv").option("header", "true").load("s3://bucket/path/")
df.write.saveAsTable("sales_raw")
```
- Use case: quickly ingest raw flat files into the lakehouse.
- JDBC (Java Database Connectivity — instructor forgot the expansion): Java library for connecting to databases; common in big data. Brings structured data from enterprise systems into Databricks.
```python
df = (spark.read.format("jdbc")
      .option("url", "jdbc:postgresql://host:5432/db")
      .option("dbtable", "public.orders")
      .option("user", "...").option("password", "...")
      .load())
df.write.saveAsTable("orders")
```
  SQL form also exists: `CREATE TABLE t USING JDBC OPTIONS (url '...', dbtable '...', user '...', password '...')`.

### External tables
- An external table points to data stored outside Databricks-managed storage (S3, ADLS = Azure Data Lake Storage) rather than Databricks storing the data.
- Uses `LOCATION` to know where data lives.
- You must have permission to access that storage — via a **storage credential** or **external location** (Unity Catalog).
- A (partly failed) lab on this exists later; kept in because instructive.

### Views
- Views reference query results without creating a physical table; useful for breaking down complex logic and reusing query results.
- **Temporary view**: visible only within the current notebook/Spark session; not saved permanently.
```sql
CREATE OR REPLACE TEMP VIEW recent_sales AS SELECT * FROM sales WHERE ...;
```
- **Global temporary view**: accessible across notebooks/sessions (on the same cluster), registered in the `global_temp` schema; query with the prefix.
```sql
CREATE OR REPLACE GLOBAL TEMP VIEW shared_sales AS SELECT ...;
SELECT * FROM global_temp.shared_sales;
```
- Use case for global temp: sharing temporary data across notebooks.

### CTAS
- `CREATE TABLE ... AS SELECT` — efficient way to create a table from a query.
- Inherits schema from the SELECT; can snapshot or pre-aggregate data.
```sql
CREATE TABLE sales_summary AS
SELECT region, SUM(amount) AS total FROM sales GROUP BY region;
```

### Generated columns
- Automatically compute values from other columns; for derived/calculated values; simplify queries and enforce consistency.
- Two types per instructor: **virtual** (computed on read) and **stored** (computed on write).
```sql
CREATE TABLE users (
  birthday DATE,
  age INT GENERATED ALWAYS AS (...expression on birthday...) STORED
);
```
  (See suspect claims re: virtual/STORED in Delta.)

### Table and column comments
- Comments document tables/columns and their purpose; track intent and metadata; help governance and collaboration.
- Can be added at creation or afterwards.
```sql
CREATE TABLE transactions (id INT COMMENT 'Transaction ID', amount DOUBLE)
COMMENT 'Stores financial data transactions by ID';
COMMENT ON TABLE transactions IS 'Stores financial data transactions by ID';
```
- Visible in **Catalog Explorer** on the table's page.

### DML statements
- DML (data manipulation language) adds, changes, or deletes data in Delta Lake tables. Instructor: what's really needed is what's done in labs; this is exposure.
- `COPY INTO` — loads data from a file location into a Delta table. Example: from S3, specifying file format, header option, merge schema.
```sql
COPY INTO my_table
FROM 's3://bucket/path/'
FILEFORMAT = CSV
FORMAT_OPTIONS ('header' = 'true')
COPY_OPTIONS ('mergeSchema' = 'true');
```
- `DELETE FROM` — deletes rows matching a predicate; **no predicate deletes all rows**. Only supported for Delta Lake tables.
```sql
DELETE FROM events WHERE date < '2020-01-01';
```
- `INSERT INTO` — inserts new rows; rows specified by VALUES, expressions, or query results. (Garbled doc note: Databricks does not support INSERT for Hive Avro tables if timestamp-millis type is present in schema.) Same as MySQL/Postgres. `INSERT OVERWRITE` table variant truncates table/partitions then inserts.
- `INSERT OVERWRITE DIRECTORY` — overwrites existing data in a directory with new values using a given Spark file format (e.g., Parquet).
```sql
INSERT OVERWRITE DIRECTORY 's3://bucket/out/'
USING PARQUET
SELECT * FROM sales;
```
- `LOAD DATA` — loads data into a **Hive SerDe** table from a user-specified directory or file (`LOAD DATA INPATH '...' INTO TABLE t`).
- `MERGE INTO` — set of updates, inserts, deletes based on a source table into a target Delta table; only supported for Delta Lake.
```sql
MERGE INTO target t
USING source s ON t.id = s.id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;
```

### SQL commands and logic overview
- Data/structure modification on Delta tables: INSERT, UPDATE, DELETE, MERGE, DROP.
- `CASE WHEN` — conditional logic.
- `PIVOT` / `UNPIVOT` — transform between long and wide formats.
- Joins: inner, left, full, plus **semi join** (left rows where a match exists in right) and **anti join** (left rows where no match exists in right).

### PIVOT clause
- Reshapes data by turning unique row values into column headers, aggregating across them; like an Excel pivot table; ideal for reporting.
```sql
SELECT * FROM (SELECT product, month, sales FROM sales_data)
PIVOT (SUM(sales) FOR month IN ('Jan', 'Feb'));
```
- Each unique value in `month` becomes a column; `SUM(sales)` computed per product.

### CASE expression
- Conditional logic, acts like an if/else block in SQL; works in SELECT, WHERE, ORDER BY.
- Use for categorization, labeling, conditional transformations.
```sql
SELECT customer_id, total_spent,
  CASE WHEN total_spent > 1000 THEN 'High Value'
       WHEN total_spent > 500  THEN 'Medium Value'
       ELSE 'Low Value' END AS customer_tier
FROM customers;
```

### Join types
- Inner: rows matching in both (customers with transactions).
- Left: all left rows + matching right (all products even if unsold).
- Right: all right rows + matching left.
- Full: all rows from both, nulls where no match.
- Semi (`LEFT SEMI JOIN`): left rows with a match in right (only left columns).
- Anti (`LEFT ANTI JOIN`): left rows with no match in right.
- Cross: all combinations (Cartesian product).
- Instructor: left joins are the most important to know how to write.
```sql
SELECT orders.order_id, orders.customer_name, payments.amount
FROM orders
LEFT JOIN payments ON orders.order_id = payments.order_id;
```

### DESCRIBE statements (exam-relevant)
- Provide metadata about objects. Variants: CATALOG, CONNECTION, CREDENTIAL, DATABASE/SCHEMA, FUNCTION, LOCATION (external location), PROCEDURE, PROVIDER, QUERY, RECIPIENT, SCHEMA, SHARE, TABLE, VOLUME.
- Exam tip: questions like "to find where some data is located, which DESCRIBE command?"
- `DESCRIBE CATALOG [EXTENDED] main` — name, comment, owner, catalog type (e.g., REGULAR); EXTENDED adds properties like created by/at, updated by/at.
- `DESCRIBE CONNECTION postgresql_connection` — connection name, comment, owner, options (URL, credentials), created at/by. (Connections = Lakehouse Federation to external DBs.)
- `DESCRIBE CREDENTIAL good_cred` — name, comment, owner, created at, what it links to (e.g., IAM role).
- `DESCRIBE SCHEMA` / `DESCRIBE DATABASE` — aliases; Databricks prefers SCHEMA. Returns schema name, description/comment, location, and (EXTENDED) properties.
- `DESCRIBE FUNCTION [EXTENDED] abs` — function name, class, usage; EXTENDED adds examples.
- `DESCRIBE EXTERNAL LOCATION best_location` — name, URL (where stored), credential name, owner. **Instructor got this on the exam** — "if you use LOCATION it'll show you where it is"; remember it.
- `DESCRIBE PROCEDURE` — in Preview at recording; procedures ≈ blocks of SQL doing more complex things than functions; probably not on exam.
- `DESCRIBE PROVIDER` — metadata of a **Delta Sharing** provider: authentication type, cloud/region, metastore ID.
- `DESCRIBE QUERY <query>` — metadata of a query's output (columns/types), not the data.
- `DESCRIBE RECIPIENT` — Delta Sharing recipient: name, authentication type, owner, activation link.
- `DESCRIBE SHARE` — share name, owner, timestamps.
- `DESCRIBE TABLE [EXTENDED]` — columns plus detailed info incl. **location**; exam tip: how to find where a table is located. (Also `DESCRIBE DETAIL` for Delta.)
- `DESCRIBE VOLUME` — shows storage location for both external and managed volumes.

### User-defined functions (UDFs)
- Custom logic callable in SQL; useful for ad hoc queries, complex transformations, small-to-medium datasets; complex logic, string parsing, custom business rules (e.g., concatenating first/last name).
```sql
CREATE FUNCTION main.default.hash_email(email STRING)
RETURNS STRING
RETURN sha2(email, 256);

SELECT main.default.hash_email(email) FROM users;
```
- SHA-2 is hashing, not encryption.
- UDF is stored in Unity Catalog under the three-level namespace `catalog.schema.function`.

### Reading files: single file vs directory
- Path determines scope: file path reads one file; directory path (trailing `/`, no wildcard needed) reads all files in it.
```python
spark.read.format("json").load("/Volumes/main/raw/data/file1.json")
spark.read.format("json").load("/Volumes/main/raw/data/")
```
- Directory reads useful for daily/weekly drops, partitioned datasets, event logs, time-series batches.

### File-format prefixes (query files directly)
- Specify format as a prefix after FROM; backticks enclose the path.
```sql
SELECT * FROM parquet.`/path/to/data/`;
SELECT * FROM csv.`/path/file.csv`;
SELECT * FROM json.`/path/file.json`;
SELECT * FROM delta.`/path/to/table/`;
```
- Common prefixes: parquet, csv, json, delta (also text, binaryFile, avro, orc).

### Parquet vs CSV
- Parquet: columnar; efficient for large-scale analytics; supports schema and data types; highly compressed/small files; fast reads of specific columns; supports nested structures; used in big data systems.
- CSV: row-based; simple, human-readable; no schema; larger, no built-in compression; slower queries (must full scan); flat only; common for Excel/simple exchange.
- Rule: use Parquet at scale; CSV for convenience.

### Structured Streaming triggers
- `availableNow`: processes all available data then stops; good for batch-like jobs or Auto Loader. `.trigger(availableNow=True)`.
- `processingTime`: runs repeatedly at fixed interval; for constantly flowing data. `.trigger(processingTime="10 seconds")`.

### Watermarking and late data
- In streaming, data can arrive late/out of order. Watermark = threshold for event-time delay; how long Spark waits for late data before finalizing a window.
- Spark drops late records arriving after the watermark.
- Prevents unbounded state growth in windowed aggregations; balances accuracy vs resource use.
```python
(df.withWatermark("event_time", "10 minutes")
   .groupBy(F.window("event_time", "5 minutes"))
   .agg(F.count("*")))
```
- Example meaning: 5-minute windows; events up to 10 minutes late included; later discarded.

### Streaming output modes
- `append`: only new rows written; no updates to existing rows; logs, events, insert-only.
- `update`: writes only updated rows; requires stateful query (key/state); rolling counts, running totals.
- `complete`: outputs entire result table each time; full aggregations.

### Triggered vs continuous pipelines (compare)
| | Triggered | Continuous |
|---|---|---|
| Execution | micro-batches on schedule | runs continuously as data arrives |
| Latency | higher, depends on trigger interval | lower, near real-time |
| Cost | more cost-effective (runs less often) | higher (always running) |
| Use | batch jobs, periodic reports | real-time dashboards, alerts |
| Compute | starts and stops | always on |
| Triggers | availableNow, processingTime | none; always running |
- Use triggered for scheduled cost-conscious workloads; continuous for low-latency real-time needs.

### Auto Loader
- Automatically, incrementally ingests new files from cloud storage with no manual tracking.
- Uses the `cloudFiles` source in Structured Streaming; supports schema evolution, multiple formats, massive scale.
- Best for large, continuously updating sources.
- Formats: CSV, JSON, Parquet, Avro, more (also ORC, text, binaryFile, XML).
- Storage: S3, ADLS, GCS, Azure Blob Storage, DBFS.
- Handles schema drift and evolution.
- Stores state in **RocksDB** in the checkpoint location for **exactly-once** processing.
- Integrates with DLT (now Lakeflow Spark Declarative Pipelines) for production pipelines.
- Two file-detection modes: directory listing and file notification.
- Recommended over plain `readStream` file source: scalable ingestion, autoscaling, lower-cost file detection.
```python
(spark.readStream.format("cloudFiles")
   .option("cloudFiles.format", "csv")
   .option("cloudFiles.schemaLocation", "/path/schema")
   .load("s3://bucket/path/")
   .writeStream.option("checkpointLocation", "/path/cp")
   .trigger(availableNow=True)
   .toTable("bronze_table"))
```

### Auto Loader modes: directory listing vs file notification
| | Directory listing (default) | File notification |
|---|---|---|
| Discovery | scans directories | cloud-native event services (e.g., SNS/SQS, Event Grid) |
| Pros | simple setup, no external dependencies | faster, more cost-effective at scale |
| Cons | slower for large directories | requires additional setup |
| Choose when | quick, easy setup | large-scale ingestion, better performance, lower cost |

### Auto Loader schema inference limitation
- By default Auto Loader may infer all fields as **string**, esp. for JSON/CSV (no strict typing): `price` (should be float) and `in_stock` (should be boolean) come in as string.
- Fixes: provide explicit schema (`.schema(...)`), use `cloudFiles.schemaLocation` (plus schema hints), or enable `cloudFiles.inferColumnTypes` = true.
```python
.option("cloudFiles.inferColumnTypes", "true")
```
- Ensures correct types; avoids downstream transformation/validation issues.

## Lab-derived facts
(Lab: "Onboard data from S3 with Auto Loader", following Databricks docs tutorial; serverless compute; notebook named "load data S3"; SQL language.)
- The docs tutorial offers per-cloud tabs (AWS, GCS, Azure, also SAP option).
- Tutorial suggests creating a cluster; instructor used existing **serverless** compute instead.
- Notebook default language can be switched to SQL per notebook; tutorial offers SQL and Python variants.
- First step: list source path (`LIST 's3://bucket/path'`) — failed with "no such file found" because Databricks had no permission to the S3 bucket. Lesson: Databricks cannot read your S3 bucket until access is configured.
- Databricks Assistant ("diagnose error") suggested IAM roles / access keys / `dbutils` — not the governed path. The correct approach: **connect via Unity Catalog** using a **storage credential** (IAM role) and an **external location**.
- Docs requirements: keep bucket in the same region as workspace; do not use dot notation in bucket names.
- Storage credential setup steps (AWS):
  1. Create IAM role with **custom trust policy**: principal is the Databricks Unity Catalog AWS role (Databricks account) allowed `sts:AssumeRole`, with `sts:ExternalId` condition — placeholder `0000` initially, updated later with the storage credential's external ID. Skip permission policy at first.
  2. Create IAM policy granting S3 access to the bucket (GetObject, PutObject, DeleteObject, ListBucket, GetBucketLocation, etc.) plus AssumeRole on itself; KMS statement only if bucket uses KMS (instructor removed it; bucket used SSE-S3).
  3. Create a second IAM policy for **file events** (for file-notification mode / managed file events — SNS/SQS permissions).
  4. Attach both policies to the role.
  5. In Databricks: **Catalog** (Catalog Explorer) → External data → Credentials → Create credential → **Storage credential** (vs service credential) → enter IAM role ARN. Option to mark **read only**.
  6. Copy the credential's **external ID** into the role's trust policy; trust policy also made **self-assuming** (role's own ARN as principal) — required by Databricks.
  7. Validate: Credentials tab → select credential → **Validate configuration** → Success. Requires being credential owner, metastore admin, or having CREATE EXTERNAL LOCATION.
- Option to bind storage credential to specific workspaces (optional).
- Even with validated credential, listing still failed — a **storage credential alone isn't enough; you need an external location** on top of it.
- Unity Catalog enablement check: in most accounts UC is enabled by default for new workspaces. Confirm via **account console → Workspaces → Metastore column** (name present = UC-enabled), or run `SELECT CURRENT_METASTORE();` in a notebook/SQL editor (returned metastore in us-west-2).
- Required permissions per tutorial: workspace with UC enabled; READ VOLUME / READ FILES on external volume or external location; path to source data; cluster creation permission (if not serverless).
- Catalog → Add connection offered Redshift etc. (Lakehouse Federation), not S3 — not the right path for files.
- External location creation: Catalog → External data → **Create external location** → **AWS Quickstart** option: enter bucket URL `s3://<bucket>`, generate a personal access token (PAT), launch AWS **CloudFormation** stack that provisions a Lambda (Databricks API function, copy zips), and S3 data access role, then registers the location.
- Error encountered: "The bucket overlaps with existing external location" — external locations cannot overlap paths.
- At line 535 the command still didn't work (lab continues in next part).
- Aside: unchecked bucket region may incur egress costs.

## Suspect or possibly outdated claims
- "flatten isn't available in standard Spark SQL; found in tools that extend Spark for XML/JSON" — wrong. `flatten(array<array<T>>)` is a built-in Spark SQL function (since Spark 2.4) and works in Databricks SQL. Also flatten works on arrays of arrays, not on structs (instructor said "array or struct").
- RDDs described as a "domain-specific language" — inaccurate; RDD is Spark's low-level distributed collection abstraction. RDD API is not supported on serverless compute / Unity Catalog shared (standard) access mode; low exam relevance today.
- Spark Streaming / GraphX / MLlib framing is old (DStreams-era); current is Structured Streaming. GraphX is essentially legacy.
- Cache slides: the statement is `CACHE TABLE`, not "CREATE TABLE". Also, Spark caching (`CACHE TABLE`) is not supported on serverless compute/SQL warehouses in the same way; Databricks emphasizes the automatic disk cache. Still, `REFRESH TABLE` semantics (lazy repopulation) are correct.
- "Unmanaged" vs "external" listed as separate table types — in Unity Catalog these are the same (external = unmanaged). Current UC types: managed, external, plus foreign tables, views, materialized views, streaming tables.
- "Data is stored in the delta log format" — imprecise: data is stored as Parquet files; the `_delta_log` holds JSON/checkpoint transaction-log files.
- Z-ORDER as "sorted indexing" — Z-ordering is multi-dimensional data co-location, not an index. Databricks now recommends **Liquid Clustering** over partitioning + Z-ORDER for new tables; predictive optimization can run OPTIMIZE/VACUUM automatically for UC managed tables.
- Global temp views "accessible across all notebooks and sessions" — only across sessions attached to the same cluster (Spark application); `global_temp` schema. Global temp views are not supported on serverless compute / UC standard access mode in many cases. Temp views are session-scoped (notebook session), not persistent.
- Generated columns "virtual vs stored" — Delta Lake generated columns are always persisted (computed on write); `GENERATED ALWAYS AS (expr)` without `STORED` keyword in Delta syntax. The virtual/stored distinction is from other databases (MySQL/Postgres). Verify syntax before teaching.
- `LOAD DATA` applies to Hive SerDe tables — legacy, Hive metastore-era; not relevant to UC.
- `INSERT OVERWRITE DIRECTORY` — legacy; less relevant in UC.
- Auto Loader "integrates with DLT" — Delta Live Tables renamed Lakeflow Spark Declarative Pipelines (Lakeflow Pipelines).
- "Auto Loader may infer all fields as string" — accurate for JSON/CSV/XML by default (when no schema hints/inferColumnTypes); Parquet/Avro keep typed schema. Also the option is `cloudFiles.inferColumnTypes`.
- Auto Loader supports DBFS — DBFS root/mounts are legacy; Databricks recommends UC volumes and external locations.
- File notification mode: Databricks now offers **managed file events** on external locations (recommended, GA), which supersedes the legacy per-stream file notification setup (`cloudFiles.useNotifications`). Verify current naming (`cloudFiles.useManagedFileEvents`).
- Triggered vs continuous: also note Structured Streaming "continuous processing" mode is different from a continuous Lakeflow pipeline; the slide mixes Structured Streaming triggers with pipeline modes. In Lakeflow pipelines, "triggered vs continuous" is a pipeline setting. Real-time mode now exists for Structured Streaming too.
- `DESCRIBE PROCEDURE` "in Preview" — stored procedures status may have changed (verify).
- `DESCRIBE CREDENTIAL` — instructor said "describe credentials"; actual is `DESCRIBE CREDENTIAL`; external location is `DESCRIBE EXTERNAL LOCATION`.
- Lab: tutorial said cluster creation required; serverless now works. The Assistant suggesting access keys / dbutils / IAM instance profiles reflects legacy (pre-UC) access patterns — UC storage credentials + external locations are the recommended approach.
- UDF example: inconsistency in namespace on slide ("UC catalog.schema"); correct is `catalog.schema.function_name`.
- "pivot/unpivot I think is MSSQL" and "not sure if MySQL has CASE" — irrelevant asides; PIVOT/UNPIVOT are supported in Databricks SQL.
