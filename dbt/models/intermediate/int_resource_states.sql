-- Coverage text -> the states a resource appears under.
-- National labels (seeds/national_coverage.csv) cover every state. Anything else is split on , + / & "and",
-- so a multi-state entry such as "Maine + New Hampshire" shows on each of those states' pages.
-- "Primarily California" counts as California. "Washington, DC" is protected from the comma split.
with distinct_coverage as (
    select distinct coverage from {{ ref('stg_resources') }} where source_tab = 'All Resources'
),
tokens as (
    select
        coverage,
        trim(unnest(regexp_split_to_array(
            replace(regexp_replace(coverage, '^Primarily\s+', ''), 'Washington, DC', 'DC_TOKEN'),
            '\s*(,|\+|/|&|\band\b)\s*'))) as token
    from distinct_coverage
    where coverage not in (select coverage from {{ ref('national_coverage') }})
)
select
    t.coverage,
    replace(t.token, 'DC_TOKEN', 'Washington, DC') as token,
    s.state_name,
    s.abbr
from tokens t
left join {{ ref('us_states') }} s on s.state_name = replace(t.token, 'DC_TOKEN', 'Washington, DC')
where t.token <> ''
