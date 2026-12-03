alter policy brazahub_galeria_autorizada_do_anuncio on storage.objects
using (
  bucket_id = 'brazahub-perfil'
  and array_length(storage.foldername(name), 1) = 2
  and (storage.foldername(name))[2] = 'galeria'
  and storage.filename(name) like '%.jpg'
  and exists (
    select 1
    from public.catalogo_profissionais c
    where c.id::text = (storage.foldername(storage.objects.name))[1]
      and (c.galeria_publica or storage.filename(storage.objects.name) ~ '^publica-(0[1-9]|1[0-2])[.]jpg$')
  )
);

alter policy brazahub_fotos_enviar_proprias on storage.objects
with check (
  bucket_id = 'brazahub-perfil'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'galeria'
  and array_length(storage.foldername(name), 1) = 2
  and storage.filename(name) ~ '^(logo|(publica-)?(0[1-9]|1[0-2]))[.]jpg$'
  and exists (
    select 1
    from public.profissionais
    where profissionais.id = (select auth.uid())
  )
);
