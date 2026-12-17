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
      title: 'One column can hold a whole nested document',
      body: 'An events feed lands in bronze. Each row has a `customer` object (id, name, address), an `items` list and a free-form `attributes` dictionary. Sometimes the whole payload is still a raw JSON **string**.\n\nNested values must be pulled out of their column before they can be filtered, joined or summed. The exam asks precise questions about nested data: which function keeps the row count, which index starts at 1, and what happens to rows with an empty array.',
      atWork: 'APIs, Kafka, logs and document databases all deliver semi-structured data, so most ingestion work includes nested columns.',
    },
    {
      id: 'concept-complex-types',
      type: 'concept',
      title: 'STRUCT, ARRAY and MAP: three complex types',
      body: 'Spark has three types that hold several values in one cell:\n\n• **STRUCT**: a fixed set of **named fields**, each with its own type. Every row has the same fields. Example: `customer STRUCT<id: BIGINT, name: STRING, city: STRING>`.\n• **ARRAY**: an **ordered list** of values of **one** type. Rows can have lists of different lengths, including empty lists. Example: `items ARRAY<STRING>`.\n• **MAP**: a set of **key-value pairs**. The keys are data, not part of the schema, so each row can have different keys. Example: `attributes MAP<STRING, STRING>`.\n\nThe three types can be nested in each other. JSON order lines usually arrive as an array of structs: `ARRAY<STRUCT<sku: STRING, qty: INT>>`.',
      takeaways: [
        'STRUCT: fixed, named fields, like a row inside a cell.',
        'ARRAY: an ordered list of one type, with a variable length.',
        'MAP: key-value pairs whose keys can differ per row.',
      ],
    },
    {
      id: 'analogy-forms',
      type: 'analogy',
      title: 'Struct, array and map on a paper order form',
      body: 'Think of a paper order form. The **address box** has the same labeled fields on every form, like a struct. The **order lines** section has as many lines as the customer filled in, like an array. In the **notes area**, customers write their own labels, such as `gift_wrap: yes` or `door_code: 4411`. The notes area is like a map, because the labels differ from form to form.',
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
      body: '• **Struct fields** use dot notation, in both SQL and PySpark: `customer.address.city`, `df.select("customer.name")`. `customer.*` turns every field of the struct into its own column.\n• **Array elements** are read by position. `items[0]` is **0-based**. `element_at(items, 1)` is **1-based**, and negative positions count from the end, so `element_at(items, -1)` is the last element.\n• **Map values** are read by key: `attributes[\'color\']` or `element_at(attributes, \'color\')`.\n\nA missing map key returns null. A position outside the array raises an error by default; `try_element_at` returns null instead.',
      takeaways: [
        'Dot notation reads a struct field; `struct.*` expands all the fields into columns.',
        '`arr[0]` is 0-based; `element_at(arr, 1)` is 1-based.',
        'A missing map key gives null; an array position out of range gives an error.',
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
      body: 'Often the JSON is not parsed yet: a Kafka message value, an API response saved as text, a bronze `raw` column. There are two ways to read it:\n\n• **Query the string directly** with the `:` path operator: `raw:customer.id`, `raw:items[0].sku` (array indexes are 0-based). The results are **strings**, so cast them with `::`, as in `raw:total::double`. Path queries suit exploration and picking out a few fields.\n• **Parse the string into a struct** with `from_json(raw, schema)`. The schema is written as a string: `\'id BIGINT, items ARRAY<STRING>\'`. `schema_of_json(\'<sample json>\')` derives that schema from an example.\n\nBy default, `from_json` does not fail on values that don’t match the schema. Those values become null, so count the nulls after parsing. Field names must match the JSON exactly, including upper and lower case.',
      takeaways: [
        '`raw:path.to.field` queries a JSON string and returns strings.',
        '`from_json(col, schema)` returns a typed STRUCT; `schema_of_json` derives the schema from a sample.',
        'Values that don’t match the `from_json` schema become null without an error.',
      ],
    },
    {
      id: 'example-json',
      type: 'example',
      title: 'Path syntax and from_json on the same column',
      code: {
        language: 'sql',
        content:
          "-- bronze.events.raw is a STRING holding JSON\n\n-- 1) Path syntax: quick extraction, results are strings\nSELECT raw:customer.id::bigint      AS customer_id,\n       raw:items[0].sku             AS first_sku,\n       raw:total::double            AS total\nFROM bronze.events;\n\n-- 2) Parse into a typed struct, then use dot notation\nSELECT e.customer.id, e.total, size(e.items) AS n_items\nFROM (\n  SELECT from_json(raw,\n    'customer STRUCT<id: BIGINT, name: STRING>, items ARRAY<STRUCT<sku: STRING, qty: INT>>, total DOUBLE'\n  ) AS e\n  FROM bronze.events\n);",
      },
      explanation: 'Path syntax is shorter, but it returns strings and every query has to parse the text again. `from_json` returns real types. When the pipeline saves the `from_json` result to a silver table, the text is parsed once, and later queries read typed columns.',
    },
    {
      id: 'concept-variant',
      type: 'concept',
      title: 'VARIANT: semi-structured without a fixed schema',
      body: '**`VARIANT`** is a third option, between a string and a struct. A VARIANT column stores semi-structured data in an efficient binary format, with no schema declared up front (Databricks Runtime 15.4 and above). Create a VARIANT value with `parse_json(raw)`. Query the value with the **same `:` path syntax** and `::` casts as a JSON string.\n\nVARIANT avoids a weakness of each alternative. A JSON string is parsed again on every query. A struct from `from_json` only holds the fields in its schema, so a new source field is left out until someone updates the schema. VARIANT keeps every field and is faster to query than a string. Databricks recommends VARIANT over JSON strings for semi-structured data.',
      takeaways: [
        '`parse_json(str)` creates a VARIANT; query it with `v:field::type`.',
        'VARIANT needs no fixed schema, like a string, but is faster to query.',
        'Databricks recommends VARIANT over storing JSON as STRING.',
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
            'Fast to query, with no casts',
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
            'Suits bronze and sources that change often',
          ],
        },
      },
      caption: 'A common split: VARIANT in bronze, so new source fields are kept, and typed columns extracted into silver.',
    },
    {
      id: 'concept-explode-family',
      type: 'concept',
      title: 'explode, explode_outer, posexplode',
      body: 'All three functions return one row **per array element** and copy the other columns along:\n\n• **`explode(arr)`**: an **empty or null array produces no rows**, so the original row disappears from the result.\n• **`explode_outer(arr)`**: an empty or null array produces **one row with a null element**, so the original row is kept.\n• **`posexplode(arr)`**: works like `explode`, and also returns each element’s **position** in a `pos` column (0-based). Use `posexplode` when order matters, as with line numbers.\n\nOn a **map**, `explode` returns two columns, `key` and `value`, with one row per entry.',
      takeaways: [
        '`explode` drops rows with empty or null arrays.',
        '`explode_outer` keeps rows with empty or null arrays, with a null element.',
        '`posexplode` adds the element’s position.',
      ],
    },
    {
      id: 'mistake-explode-drops',
      type: 'mistake',
      title: '“explode keeps every order”',
      myth: '“`explode(items)` can only add rows, so every order is still in the result.”',
      reality: 'An order with an empty or null `items` array produces **zero** rows after `explode`, so the order disappears from the result. An inner join drops unmatched rows in the same way. If every order must stay in the result, use **`explode_outer`**.',
    },
    {
      id: 'concept-flatten',
      type: 'concept',
      title: 'flatten: merges an array of arrays into one array',
      body: '`flatten` is easy to confuse with `explode`. `flatten` takes an **array of arrays** and removes **one level of nesting**. The result is a single array **in the same row**:\n\n`flatten(array(array(1, 2), array(3)))` returns `[1, 2, 3]`\n\nThe row count does not change. Use `flatten` when a row holds a list of lists and you want one list. An example is an order with several shipments, each with its own list of items.\n\n`flatten` is built into both Spark SQL and PySpark. `flatten` does not work on structs; to expand a struct into columns, use `customer.*`.',
      takeaways: [
        '`flatten` turns `ARRAY<ARRAY<T>>` into `ARRAY<T>`, in the same row.',
        '`explode` turns array elements into rows, so the row count changes.',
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
      caption: 'Use explode to get one row per element. Use flatten to get one simpler array in the same row.',
    },
    {
      id: 'concept-array-functions',
      type: 'concept',
      title: 'Array functions: answer questions without exploding',
      body: 'Many questions about an array don’t need one row per element:\n\n• `size(items)`: the number of elements.\n• `array_contains(tags, \'vip\')`: true or false, useful in a filter.\n• `element_at(items, 1)`: a single element (1-based).\n• `sort_array(arr)`: the array in ascending order. For descending order, pass `false` as the second argument (`asc=False` in PySpark).\n• `array_distinct(arr)`: the array without duplicates.\n• `array_union`, `array_intersect`, `array_except`: combine or compare two arrays.\n\nTo find orders that contain a gift, `explode` would first create a row for every order line. `array_contains` checks each order without adding rows.',
      takeaways: [
        'Know `size`, `array_contains`, `element_at`, `sort_array` and `array_distinct`.',
        'When the answer is one value per row, prefer an array function over `explode` + `groupBy`.',
      ],
    },
    {
      id: 'concept-higher-order',
      type: 'concept',
      title: 'Higher-order functions: a lambda over each element',
      body: 'A **higher-order function** takes a small lambda and applies it to the elements of an array, without exploding the array:\n\n• `transform(items, x -> x.qty * x.price)` returns a new array of line totals.\n• `filter(items, x -> x.qty > 0)` returns only the elements that pass the condition.\n• `exists(items, x -> x.sku = \'GIFT\')` returns true if any element matches.\n• `aggregate(arr, 0, (acc, x) -> acc + x)` combines all elements into one value, here a sum that starts at 0.\n\nIn PySpark: `F.transform("items", lambda x: x.qty * x.price)`. The lambda becomes a Spark expression that runs inside the engine, so it avoids the serialization cost of a Python UDF.',
      takeaways: [
        '`transform` changes each element; `filter` keeps some elements; `exists` checks for any match; `aggregate` combines all elements into one value.',
        'Higher-order functions work per element without changing the row count.',
      ],
    },
    {
      id: 'concept-collect',
      type: 'concept',
      title: 'collect_list and collect_set: the inverse of explode',
      body: 'Two aggregate functions do the reverse of `explode`: they **build** an array from rows.\n\n• `collect_list(col)` gathers every value in the group into an array, **duplicates included**.\n• `collect_set(col)` gathers only the **distinct** values.\n\n`groupBy("order_id").agg(F.collect_list("sku"))` returns one row per order with an array of its SKUs. Both functions skip nulls. The order of the elements is **not guaranteed**, so wrap the result in `sort_array` when order matters.',
      takeaways: [
        '`collect_list` keeps duplicates; `collect_set` removes them.',
        'The element order isn’t guaranteed; use `sort_array` when order matters.',
      ],
    },
    {
      id: 'example-roundtrip',
      type: 'example',
      title: 'Explode, aggregate, collect back',
      code: {
        language: 'python',
        content:
          'from pyspark.sql import functions as F\n\nlines = (orders                                   # items: ARRAY<STRUCT<sku: STRING, qty: INT, price: DOUBLE>>\n  .select("order_id", F.explode_outer("items").alias("line"))\n  .select("order_id", "line.*"))                   # struct -> sku, qty, price columns\n\nper_order = (lines\n  .groupBy("order_id")\n  .agg(F.sum(F.col("qty") * F.col("price")).alias("order_total"),\n       F.collect_set("sku").alias("distinct_skus")))\n\n# The total without exploding:\norders.select("order_id",\n  F.aggregate(F.transform("items", lambda x: x.qty * x.price),\n              F.lit(0.0), lambda acc, x: acc + x).alias("order_total"))',
      },
      explanation: '`explode_outer` keeps orders with no lines, `line.*` expands the struct into columns, and `collect_set` builds an array of SKUs per order. The last statement calculates the total with higher-order functions and never changes the row count. The two totals differ in two cases. For an order with an empty array, `sum` returns null and `aggregate` returns its start value, 0.0. If one line has a null `qty` or `price`, `sum` skips that line, but `aggregate` returns null for the whole order.',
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
        c: 'The query fails, because Spark does not allow one `explode` inside another. Exploding would also break the one-row-per-order requirement.',
        d: '`collect_list` is an aggregate that builds an array from many rows. Here it would add another level of nesting.',
      },
      explanation: '`flatten` turns an array of arrays into a single array in the same row, so the row count does not change. `explode` turns each array element into a separate row, which here would give one row per shipment.',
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
      explanation: 'On a STRING column that holds JSON, the Databricks `:` path syntax extracts a field (`col:a.b`) and returns a string, and `::type` casts the result. Dot notation needs a STRUCT, typically produced by `from_json`. The same `:` syntax also works on VARIANT columns.',
      examObjective:
        'Ingest semi-structured and unstructured data (for example, JSON and nested data) via Lakeflow Connect and other managed connectors into UnityCatalog–governed Delta tables.',
    },
    {
      id: 'flash-explode-family',
      type: 'flashcard',
      front: 'What does each function do: explode, explode_outer, posexplode, flatten?',
      back: '**explode**: one row per element; a row with an empty or null array disappears. **explode_outer**: the same, but keeps that row with a null element. **posexplode**: like explode, plus the element’s position. **flatten**: turns an array of arrays into one array in the same row.',
    },
    {
      id: 'recap',
      type: 'recap',
      title: 'You can now work with data inside a column',
      points: [
        'STRUCT has fixed named fields (dot notation, `s.*`), ARRAY is an ordered list, and MAP has keys that vary per row.',
        '`arr[0]` is 0-based; `element_at(arr, 1)` is 1-based.',
        'For JSON strings, `raw:path::type` queries a field and `from_json` parses the string into a STRUCT.',
        'VARIANT, created with `parse_json`, stores semi-structured data without a fixed schema and is faster to query than a string.',
        '`explode` drops rows with empty arrays, `explode_outer` keeps those rows, and `posexplode` adds the element’s position.',
        '`flatten` merges an array of arrays and keeps the row count.',
        '`size`, `array_contains`, `transform`, `filter` and `exists` answer per-row questions without exploding.',
        '`collect_list` (with duplicates) and `collect_set` (distinct values) build arrays from rows.',
      ],
      closing: 'You can now turn nested data into flat, typed columns. Next: removing duplicates and summarizing the rows. 🧮',
    },
  ],
}
