-- Hiçbir şeyi değiştirmez, yalnızca izinleri listeler.
select 'tablo' tur, c.relname ad, case when c.relrowsecurity then 'RLS açık' else 'RLS KAPALI' end durum, '' kural
from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'
union all select 'kural', schemaname||'.'||tablename, policyname||' / '||cmd||' / '||array_to_string(roles,','), coalesce(qual,'')||' | '||coalesce(with_check,'')
from pg_policies where schemaname in ('public','storage')
union all select 'depo', id, case when public then 'HERKESE AÇIK' else 'gizli' end, '' from storage.buckets;
