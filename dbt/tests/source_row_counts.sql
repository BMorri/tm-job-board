-- The Dec 2026 workbook: All Resources 105 rows, State Resources 73, Music Resources 36.
-- A change here means the source changed: check the new rows, then update these counts.
with expected(source_tab, n) as (values ('All Resources', 105), ('State Resources', 73), ('Music Resources', 36)),
actual as (select source_tab, count(*) as n from {{ ref('stg_resources') }} group by 1)
select e.source_tab, e.n as expected, a.n as actual
from expected e left join actual a using (source_tab)
where a.n is distinct from e.n
