-- Every row on the State and Music tabs must also be on All Resources (the app reads only All Resources).
select s.source_tab, s.resource, s.link
from {{ ref('stg_resources') }} s
where s.source_tab <> 'All Resources'
  and not exists (
    select 1 from {{ ref('stg_resources') }} a
    where a.source_tab = 'All Resources' and a.resource = s.resource and a.link = s.link)
