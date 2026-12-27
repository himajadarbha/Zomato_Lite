-- The PRD's review metrics for the last 30 days.

select
  count(*) filter (where status = 'published')                              as published_reviews,
  round(100.0 * count(*) filter (where body is not null) / nullif(count(*), 0)) as percent_with_comment,
  round(100.0 * count(*) / nullif((
    select count(*) from events
    where name = 'review_form_opened' and created_at > now() - interval '30 days'
  ), 0))                                                                    as percent_form_completion
from reviews
where created_at > now() - interval '30 days';

-- Views, forms opened and reviews submitted by QR code location
select coalesce(source, 'direct') as source, name, count(*)
from events
where created_at > now() - interval '30 days'
group by 1, 2 order by 1, 2;
