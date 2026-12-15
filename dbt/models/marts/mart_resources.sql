-- Display-ready job resources: one row per resource, with the list of states it appears under
-- (empty for national resources, which show for every state and under "All States").
select
    c.source_row,
    c.resource,
    c.link,
    c.category,
    c.coverage,
    c.scope,
    c.is_music,
    c.resource_type,
    c.check_site,
    c.notes,
    coalesce(
        (select list(s.state_name order by s.state_name) from {{ ref('int_resource_states') }} s where s.coverage = c.coverage),
        []::varchar[]
    ) as states
from {{ ref('int_resources_clean') }} c
where c.dup_rank = 1
  and c.resource not in (select resource from {{ ref('source_exclusions') }})
