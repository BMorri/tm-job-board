-- Each of the 50 states and Washington, DC has at least one state-specific resource.
select u.state_name
from {{ ref('us_states') }} u
where not exists (select 1 from {{ ref('mart_resources') }} m where list_contains(m.states, u.state_name))
