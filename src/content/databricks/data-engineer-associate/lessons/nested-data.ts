import type { Lesson } from '@/types/content'

/**
 * Lesson: nested and semi-structured data — struct/array/map types, dot and
 * index access, JSON strings (from_json, `:` paths), VARIANT, the explode
 * family vs flatten, array functions, higher-order functions, and
 * collect_list/collect_set.
 * Maps to exam Section 3 (exploding arrays; manipulating table structures)
 * and Section 2 (ingest JSON and nested data).
 *
 * Verified 2026-12-12: `:` on JSON strings returns strings, arrays 0-based —
 * docs.databricks.com/aws/en/semi-structured/json; VARIANT, parse_json,
 * DBR 15.4+, recommended over JSON strings — /semi-structured/variant.
 * flatten is a built-in Spark SQL function (transcript claim otherwise is
 * wrong).
 */
export const nestedDataLesson: Lesson = {
  id: 'nested-data',
  title: 'Nested and semi-structured data',
  summary:
    'Structs, arrays and maps and how to reach inside them; parsing JSON strings or storing them as VARIANT; explode vs explode_outer vs flatten; and array functions that avoid exploding.',
  status: 'complete',
  cards: [
    {
      id: 'hook',
      type: 'scenario',
      eyebrow: 'Why this matters',
      title: 'One column, a whole document inside',
      body: 'An events feed lands in bronze. Each row has a `customer` object (id, name, address), an `items` list and a free-form `attributes` dictionary. Sometimes the whole payload is still a raw JSON **string**.\n\nNone of the nested data can be filtered, joined or summed until you can reach inside it. The exam asks precise questions about nested data: which function keeps the row count, which index starts at 1, what happens to rows with an empty array.',
      atWork:
        'Semi-structured sources (APIs, Kafka, logs, document databases) are the normal case, not the exception.',
    },
    {
      id: 'concept-complex-types',
      type: 'concept',
      title: 'Three complex types',
      body: 'Spark has three types that hold several values in one cell:\n\n• **STRUCT**: a fixed set of **named fields**, each with its own type. `customer STRUCT<id: BIGINT, name: STRING, city: STRING>`. Every row has the same fields.\n• **ARRAY**: an **ordered list** of values of **one** type. `items ARRAY<STRING>`. Rows can have different lengths, including zero.\n• **MAP**: **key → value** pairs where the keys are data, not schema. `attributes MAP<STRING, STRING>`. Rows can have different keys.\n\nThe three types nest freely: an array of structs (`ARRAY<STRUCT<sku: STRING, qty: INT>>`) is how most JSON order lines arrive.',
      takeaways: [
        'STRUCT = fixed named fields (like a nested row).',
        'ARRAY = ordered list of one type, variable length.',
        'MAP = dynamic keys → values.',
      ],
    },
    {
      id: 'analogy-forms',
      type: 'analogy',
      title: 'A form, a list and a tag set',
      body: 'Think of a paper order form. The **address box** has the same labeled fields on every form: a struct. The **order lines** section has as many lines as the customer filled in: an array. The **"notes" area**, where anyone can write `gift_wrap: yes` or `door_code: 4411`, is a map, because the labels themselves vary.',
      mapping: [
        { from: 'Address box with fixed labeled fields', to: 'STRUCT: access by field name' },
        { from: 'Variable number of order lines', to: 'ARRAY: access by position, or explode' },
        { from: 'Free-form labeled notes', to: 'MAP: access by key' },
      ],
    },
    {
      id: 'concept-access',
      type: 'concept',
      title: 'Reaching inside: dots, brackets, element_at',
      body: '• **Struct fields** use dot notation, identically in SQL and PySpark: `customer.address.city`, `df.select("customer.name")`. `customer.*` expands every field into its own column, the quickest way to flatten a struct.\n• **Array elements** by position: `items[0]` is **0-based**. `element_at(items, 1)` is **1-based**; negative positions count from the end (`element_at(items, -1)` = last).\n• **Map values** by key: `attributes[\'color\']` or `element_at(attributes, \'color\')`. A missing key returns null.',
      takeaways: [
        'Dot notation for structs; `struct.*` to expand.',
        '`arr[0]` is 0-based; `element_at(arr, 1)` is 1-based.',
        'Maps: `m[\'key\']`; missing key → null.',
      ],
    },
    {
      id: 'tf-element-at',
      type: 'truefalse',
      statement: 'For `items = [\'book\', \'pen\', \'mug\']`, both `items[1]` and `element_at(items, 1)` return `\'book\'`.',
      answer: false,
      explanation:
        'Bracket indexing is **0-based**, so `items[1]` is `\'pen\'`. `element_at` is **1-based**, so `element_at(items, 1)` is `\'book\'`. The first element is `items[0]` or `element_at(items, 1)`.',
    },
    {
      id: 'concept-json-strings',
      type: 'concept',
      title: 'JSON that is still a string',
      body: 'Often the JSON is not parsed yet: a Kafka message value, an API response saved as text, a bronze `raw` column. Two ways in:\n\n• **Query the string directly** with the `:` path operator: `raw:customer.id`, `raw:items[0].sku` (array indexes 0-based). Results come back as **strings**; cast with `::`, as in `raw:total::double`. Good for exploring and for picking out a few fields.\n• **Parse it into a struct** with `from_json(raw, schema)`. The schema is a DDL string (`\'id BIGINT, items ARRAY<STRING>\'`). `schema_of_json(\'<sample json>\')` derives a schema from an example. The parsed column is a typed STRUCT, and every function in this lesson applies.\n\nRows that don’t match the schema parse to null rather than failing, so check null counts after `from_json`.',
      takeaways: [
        '`raw:path.to.field` queries a JSON string; results are strings.',
        '`from_json(col, schema)` → typed STRUCT; `schema_of_json` infers a schema.',
      ],
    },
    {
      id: 'example-json',
      type: 'example',
      title: 'Both approaches on the same column',
      code: {
        language: 'sql',
        content:
          "-- bronze.events.raw is a STRING holding JSON\n\n-- 1) Path syntax: quick extraction, results are strings\nSELECT raw:customer.id::bigint      AS customer_id,\n       raw:items[0].sku             AS first_sku,\n       raw:total::double            AS total\nFROM bronze.events;\n\n-- 2) Parse once into a typed struct, then use dot notation\nSELECT e.customer.id, e.total, size(e.items) AS n_items\nFROM (\n  SELECT from_json(raw,\n    'customer STRUCT<id: BIGINT, name: STRING>, items ARRAY<STRUCT<sku: STRING, qty: INT>>, total DOUBLE'\n  ) AS e\n  FROM bronze.events\n);",
      },
      explanation:
        'Path syntax re-parses the text on every query and returns strings. `from_json` parses once into real types, the better silver-layer shape.',
    },
    {
      id: 'concept-variant',
      type: 'concept',
      title: 'VARIANT: semi-structured without a fixed schema',
      body: 'A third option sits between "string" and "struct". **`VARIANT`** is a column type that stores semi-structured data in an efficient binary encoding, with no schema up front (Databricks Runtime 15.4+). Create a VARIANT value with `parse_json(raw)`; query it with the **same `:` path syntax** and `::` casts.\n\nWhy VARIANT exists: a STRING is re-parsed on every query, and a STRUCT breaks or drops data when the source adds or changes fields. VARIANT keeps the string’s flexibility with much better query performance. Databricks recommends VARIANT over JSON strings for semi-structured data.',
      takeaways: [
        '`parse_json(str)` → VARIANT; query with `v:field::type`.',
        'VARIANT is flexible like a string, but faster to query.',
        'VARIANT is recommended over storing JSON as STRING.',
      ],
    },
    {
      id: 'diagram-struct-variant',
      type: 'diagram',
      title: 'Typed struct or VARIANT?',
      spec: {
        kind: 'compare',
        left: {
          label: 'STRUCT via from_json',
          sublabel: 'schema decided up front',
          tone: 'brand',
          items: [
            'Every field typed and named',
            'Fastest to query; columnar',
            'New or changed source fields need a schema change',
          ],
        },
        right: {
          label: 'VARIANT via parse_json',
          sublabel: 'schema decided at read',
          tone: 'accent',
          items: [
            'Stores whatever arrives',
            'Query with `v:path::type`',
            'Ideal for bronze and fast-changing sources',
          ],
        },
      },
      caption:
        'A common split: VARIANT in bronze to absorb drift, typed columns extracted into silver.',
    },
    {
      id: 'concept-explode-family',
      type: 'concept',
      title: 'explode, explode_outer, posexplode',
      body: 'All three functions turn one row into one row **per element**, copying the other columns:\n\n• **`explode(arr)`**: one row per element. An **empty or null array produces no rows**: the parent row disappears.\n• **`explode_outer(arr)`**: the same, but an empty or null array yields **one row with null**, so the parent survives.\n• **`posexplode(arr)`**: also returns each element’s **position** (0-based) as a `pos` column, for when order matters (line numbers).\n\nOn a **map**, `explode` returns two columns, `key` and `value`, one row per entry.',
      takeaways: [
        'explode drops rows with empty/null arrays.',
        'explode_outer keeps rows with empty/null arrays, with a null element.',
        'posexplode adds the element’s position.',
      ],
    },
    {
      id: 'mistake-explode-drops',
      type: 'mistake',
      title: '“explode keeps every order”',
      myth: '“`explode(items)` can only add rows, so every order is still in the result.”',
      reality:
        'An order with `items = []` or `items = null` produces **zero** rows after `explode`, so it vanishes, like an unmatched row in an inner join. If every parent must survive (an order with no lines is still an order), use **`explode_outer`**.',
    },
    {
      id: 'concept-flatten',
      type: 'concept',
      title: 'flatten: fewer brackets, same rows',
      body: '`flatten` is easy to confuse with explode. `flatten` takes an **array of arrays** and removes **one level of nesting**, giving a single array **in the same row**:\n\n`flatten(array(array(1, 2), array(3)))` → `[1, 2, 3]`\n\nThe row count does not change. Use `flatten` when data arrives as batches of lists (an order with several shipments, each a list of items) and you want one list per row. `flatten` is a built-in Spark SQL and PySpark function; it works on arrays of arrays, not on structs.',
      takeaways: [
        'flatten: `ARRAY<ARRAY<T>>` → `ARRAY<T>`, same row.',
        'explode: array → rows; row count grows.',
      ],
    },
    {
      id: 'diagram-explode-flatten',
      type: 'diagram',
      title: 'explode vs flatten',
      spec: {
        kind: 'compare',
        left: {
          label: 'explode',
          sublabel: 'array → rows',
          tone: 'warn',
          items: [
            '`[a, b, c]` → 3 rows',
            'Row count grows (or shrinks for empty arrays)',
            'Changes the table’s grain',
          ],
        },
        right: {
          label: 'flatten',
          sublabel: 'array of arrays → array',
          tone: 'good',
          items: [
            '`[[a, b], [c]]` → `[a, b, c]`',
            'Row count unchanged',
            'Grain unchanged',
          ],
        },
      },
      caption: 'Ask: do I want more rows, or a simpler array in the same row?',
    },
    {
      id: 'concept-array-functions',
      type: 'concept',
      title: 'Array functions: answer questions without exploding',
      body: 'Many questions about an array don’t need one row per element:\n\n• `size(items)`: number of elements.\n• `array_contains(tags, \'vip\')`: true/false; ideal inside `filter`.\n• `element_at(items, 1)`: a single element (1-based).\n• `sort_array(arr)` (ascending; `asc=False` / `false` for descending) and `array_distinct(arr)`.\n• `array_union`, `array_intersect`, `array_except` combine two arrays.\n\nExploding a billion orders to check for a gift line multiplies the data; `array_contains` answers the question in place.',
      takeaways: [
        'size, array_contains, element_at, sort_array, array_distinct.',
        'Prefer an array function over explode + groupBy when the answer is per row.',
      ],
    },
    {
      id: 'concept-higher-order',
      type: 'concept',
      title: 'Higher-order functions: a lambda over each element',
      body: 'When each element needs computing, **higher-order functions** apply a small lambda inside the array, without exploding:\n\n• `transform(items, x -> x.qty * x.price)` → a new array of line totals.\n• `filter(items, x -> x.qty > 0)` → only the elements that pass.\n• `exists(items, x -> x.sku = \'GIFT\')` → true if any element matches.\n• `aggregate(arr, 0, (acc, x) -> acc + x)` → fold to one value.\n\nIn PySpark: `F.transform("items", lambda x: x.qty * x.price)`. Higher-order functions run inside the engine, unlike a Python UDF.',
      takeaways: [
        'transform = map over elements; filter = keep some; exists = any match.',
        'Element-wise logic without changing the row count.',
      ],
    },
    {
      id: 'concept-collect',
      type: 'concept',
      title: 'collect_list and collect_set: the inverse of explode',
      body: 'The other way round, an aggregate can **build** an array from rows:\n\n• `collect_list(col)` gathers every value in the group into an array, **duplicates included**.\n• `collect_set(col)` gathers the **distinct** values.\n\n`groupBy("order_id").agg(F.collect_list("sku"))` rebuilds the items array that `explode` took apart. Element order in the result is **not guaranteed**; wrap the result in `sort_array` when order matters. Nulls are skipped.',
      takeaways: [
        'collect_list keeps duplicates; collect_set removes them.',
        'The element order isn’t guaranteed; use sort_array if needed.',
      ],
    },
    {
      id: 'example-roundtrip',
      type: 'example',
      title: 'Explode, aggregate, collect back',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nlines = (orders                                   # items: ARRAY<STRUCT<sku, qty, price>>\n  .select("order_id", F.explode_outer("items").alias("line"))\n  .select("order_id", "line.*"))                   # struct -> sku, qty, price columns\n\nper_order = (lines\n  .groupBy("order_id")\n  .agg(F.sum(F.col("qty") * F.col("price")).alias("order_total"),\n       F.collect_set("sku").alias("distinct_skus")))\n\n# Same total without exploding:\norders.select("order_id",\n  F.aggregate(F.transform("items", lambda x: x.qty * x.price),\n              F.lit(0.0), lambda acc, x: acc + x).alias("order_total"))',
      },
      explanation:
        '`explode_outer` keeps orders with no lines; `line.*` expands the struct; `collect_set` rebuilds an array. The last statement reaches the same total with higher-order functions and never changes the row count.',
    },
    {
      id: 'mcq-explode-flatten',
      type: 'mcq',
      question:
        'Column `shipments` has type `ARRAY<ARRAY<STRING>>`: each order holds several shipments, each a list of SKUs. The table must keep **one row per order** with a single array of all the order’s SKUs. Which expression does this?',
      options: [
        { id: 'a', text: '`flatten(shipments)`' },
        { id: 'b', text: '`explode(shipments)`' },
        { id: 'c', text: '`explode(explode(shipments))`' },
        { id: 'd', text: '`collect_list(shipments)`' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: '`flatten` removes one level of nesting in place: `[[a, b], [c]]` → `[a, b, c]`, with the row count unchanged.',
        b: '`explode` produces one row **per shipment**, changing the grain away from one row per order.',
        c: 'Nested generators aren’t allowed in one expression, and the goal was to keep one row per order anyway.',
        d: '`collect_list` is an aggregate that builds arrays from many rows; it would nest the arrays further.',
      },
      explanation:
        '`flatten` turns an array of arrays into a single array in the same row, so the row count does not change. `explode` turns array elements into separate rows. `flatten` is a built-in Spark SQL function.',
      examObjective:
        'Manipulate columns, rows, and table structures by adding, dropping, splitting, renaming column names, applying filters, and exploding arrays.',
    },
    {
      id: 'mcq-json',
      type: 'mcq',
      question:
        'Bronze column `payload` is a STRING containing JSON like `{"customer": {"id": 42}, "total": "19.90"}`. An analyst needs the customer id as a number in a quick SQL query, without changing the table. Which expression works?',
      options: [
        { id: 'a', text: '`payload:customer.id::bigint`' },
        { id: 'b', text: '`payload.customer.id`' },
        { id: 'c', text: '`explode(payload)`' },
        { id: 'd', text: '`element_at(payload, \'customer\')`' },
      ],
      correct: ['a'],
      optionFeedback: {
        a: 'The `:` operator extracts a path from a JSON string (the result is a string) and `::bigint` casts it.',
        b: 'Dot notation works on STRUCT columns; `payload` is a STRING, so it would first need `from_json`.',
        c: '`explode` needs an array or map, not a string.',
        d: '`element_at` works on arrays and maps, not on a JSON string.',
      },
      explanation:
        'On a STRING column holding JSON, Databricks SQL’s `:` path syntax extracts fields (`col:a.b`, arrays 0-based) and returns strings; `::type` casts the result. Dot notation needs a STRUCT, typically produced by `from_json`. The same `:` syntax also works on VARIANT columns.',
      examObjective:
        'Ingest semi-structured and unstructured data (for example, JSON and nested data) via Lakeflow Connect and other managed connectors into UnityCatalog–governed Delta tables.',
    },
    {
      id: 'flash-explode-family',
      type: 'flashcard',
      front: 'explode vs explode_outer vs posexplode vs flatten: one line each?',
      back: '**explode**: one row per element; empty/null arrays drop the row. **explode_outer**: same, but keeps the row with null. **posexplode**: adds the element’s position. **flatten**: array of arrays → one array, same row.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now work with data inside a column',
      points: [
        'STRUCT = named fields (dot notation, `s.*`), ARRAY = ordered list, MAP = dynamic keys.',
        '`arr[0]` is 0-based; `element_at(arr, 1)` is 1-based.',
        'JSON strings: `raw:path::type` to query, `from_json` + `schema_of_json` to parse; VARIANT (`parse_json`) for flexible, fast semi-structured storage.',
        'explode drops rows with empty arrays, explode_outer keeps those rows, posexplode adds the element’s position; flatten keeps the row count.',
        'size, array_contains, transform, filter, exists answer per-row questions without exploding.',
        'collect_list (with duplicates) / collect_set (distinct) build arrays back.',
      ],
      closing: 'The data is flat and typed. Next: getting rid of duplicates and summarizing what is left. 🧮',
    },
  ],
}
