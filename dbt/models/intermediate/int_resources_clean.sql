-- One row per distinct resource, from the All Resources tab (which holds every row of the other two tabs).
-- Duplicates (same link and same coverage after normalizing) keep their first row.
with base as (
    select * from {{ ref('stg_resources') }} where source_tab = 'All Resources'
),
music_tab as (
    select distinct lower(link) as link_key from {{ ref('stg_resources') }} where source_tab = 'Music Resources'
),
keyed as (
    select
        b.*,
        regexp_replace(regexp_replace(lower(b.link), '^https?://(www\.)?', ''), '/+$', '') as link_key,
        regexp_replace(b.coverage, '^Primarily\s+', '') as coverage_key
    from base b
),
ranked as (
    select *, row_number() over (partition by link_key, coverage_key order by source_row) as dup_rank
    from keyed
)
select
    r.source_row,
    r.resource,
    r.link,
    r.category,
    r.coverage,
    case
        when n.coverage is not null then 'National'
        when (select count(*) from {{ ref('int_resource_states') }} s where s.coverage = r.coverage) > 1 then 'Multi-state'
        else 'State'
    end as scope,
    -- Music: listed on the Music Resources tab, or a music category / name
    (lower(r.link) in (select link_key from music_tab)
        or r.category ilike '%music%' or r.resource ilike '%music%') as is_music,
    case
        when r.category ilike '%director%' then 'Directory'
        when r.category ilike '%association%' or r.category ilike '%organization%' then 'Association'
        else 'Job board'
    end as resource_type,
    -- Association sites where a jobs page is not confirmed: the card says "Check site for postings"
    (r.category ilike '%check for jobs%' or coalesce(r.notes, '') ilike '%not confirmed%') as check_site,
    case when r.notes = 'Association website; job board not confirmed' then null else r.notes end as notes,
    r.dup_rank
from ranked r
left join {{ ref('national_coverage') }} n on n.coverage = r.coverage
