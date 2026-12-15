-- One row per resource per source tab, as entered. Only whitespace is trimmed.
-- Confirmed fixes to the source live in seeds/source_corrections.csv.
select
    r.source_tab,
    r.source_row,
    trim(r.resource)  as resource,
    coalesce(c.corrected_value, trim(coalesce(nullif(trim(r.link), ''), r.link_target))) as link,
    trim(r.link)      as source_link,
    trim(r.category)  as category,
    trim(r.coverage)  as coverage,
    nullif(trim(r.notes), '') as notes
from read_parquet('{{ var("staged_dir") }}/resources.parquet') r
left join {{ ref('source_corrections') }} c
    on c.resource = trim(r.resource) and c.field = 'link'
