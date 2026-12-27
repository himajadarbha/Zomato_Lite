-- The PRD's review metrics for the last 30 days, for each restaurant.

select
  r.name,
  count(v.*) filter (where v.status = 'published')                                  as published_reviews,
  round(100.0 * count(v.body) / nullif(count(v.*), 0))                              as percent_with_comment,
  round(100.0 * count(v.*) / nullif((
    select count(*) from events e
    where e.restaurant_id = r.id and e.name = 'review_form_opened'
      and e.created_at > now() - interval '30 days'
  ), 0))                                                                            as percent_form_completion
from restaurants r
left join reviews v on v.restaurant_id = r.id and v.created_at > now() - interval '30 days'
group by r.id, r.name
order by r.name;

-- Views, forms opened and reviews submitted by restaurant and QR code location
select r.name as restaurant, coalesce(e.source, 'direct') as source, e.name as event, count(*)
from events e join restaurants r on r.id = e.restaurant_id
where e.created_at > now() - interval '30 days'
group by 1, 2, 3 order by 1, 2, 3;
