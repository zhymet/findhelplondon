update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || '{"role":"admin","name":"Admin name","org":"city"}'::jsonb
where email = 'admin@example.com'
returning id, email, raw_app_meta_data;