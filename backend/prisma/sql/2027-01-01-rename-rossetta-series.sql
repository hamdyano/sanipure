-- Run on the live server's database right after deploying the code that
-- renames the "Rossetta" series option to "Rosetta" (toilets and washbasins).
-- Products saved with the old spelling would otherwise stop matching the
-- Series filter. Changes nothing else, and is safe to run more than once.

UPDATE "Product"
SET "attributes" = jsonb_set("attributes", '{series}',
  CASE WHEN jsonb_typeof("attributes"->'series') = 'array' THEN (
    -- A product can have several series: rename it in the list, keeping the order.
    SELECT jsonb_agg(name ORDER BY place) FROM (
      SELECT CASE WHEN old = '"Rossetta"' THEN '"Rosetta"' ELSE old END AS name, min(nr) AS place
      FROM jsonb_array_elements("attributes"->'series') WITH ORDINALITY AS list(old, nr)
      GROUP BY 1
    ) AS renamed
  ) ELSE '"Rosetta"' END)
WHERE "attributes"->'series' @> '"Rossetta"';
