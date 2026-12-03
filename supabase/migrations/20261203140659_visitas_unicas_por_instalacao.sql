alter table public.profissionais
  add column if not exists total_dispositivos bigint not null default 0
  check (total_dispositivos >= 0);

create table if not exists brazahub_private.dispositivos_por_perfil (
  profissional_id uuid not null references public.profissionais(id) on delete cascade,
  dispositivo_hash bytea not null,
  primary key (profissional_id, dispositivo_hash)
);
alter table brazahub_private.dispositivos_por_perfil enable row level security;
revoke all on brazahub_private.dispositivos_por_perfil from public, anon, authenticated;

alter table brazahub_private.limites_visitas add column if not exists rede_hash bytea;

create or replace function public.criar_identificador_visitas()
returns uuid
language sql
security invoker
set search_path = ''
as $$ select gen_random_uuid(); $$;

revoke all on function public.criar_identificador_visitas() from public;
grant execute on function public.criar_identificador_visitas() to anon, authenticated;

create or replace function brazahub_private.contar_dispositivo_no_perfil(profissional_id uuid, instalacao_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  minuto timestamptz := date_trunc('minute', statement_timestamp());
  cabecalhos jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  rede text := coalesce(nullif(left(cabecalhos ->> 'cf-connecting-ip', 64), ''), 'anonimo');
  chave uuid;
  dispositivo bytea;
  rede_temporaria bytea;
begin
  if instalacao_id is null or substring(instalacao_id::text, 15, 1) <> '4' then return; end if;

  perform 1 from public.profissionais p
  where p.id = $1 and exists (
    select 1 from public.catalogo_profissionais c where c.id = p.id
  ) for no key update;
  if not found then return; end if;

  select k.segredo into strict chave from brazahub_private.chave_visitas k where k.unica;
  dispositivo := sha256(convert_to(chave::text || ':instalacao:' || $1::text || ':' || $2::text, 'UTF8'));
  if exists (
    select 1 from brazahub_private.dispositivos_por_perfil d
    where d.profissional_id = $1 and d.dispositivo_hash = dispositivo
  ) then return; end if;

  rede_temporaria := sha256(convert_to(chave::text || ':rede:' || minuto::text || ':' || rede, 'UTF8'));
  delete from brazahub_private.limites_visitas l where l.janela < minuto - interval '1 minute';
  if (select count(*) from brazahub_private.limites_visitas l
      where l.profissional_id = $1 and l.janela = minuto) >= 20
     or (select count(*) from brazahub_private.limites_visitas l
      where l.profissional_id = $1 and l.janela = minuto and l.rede_hash = rede_temporaria) >= 6 then
    return;
  end if;

  insert into brazahub_private.dispositivos_por_perfil (profissional_id, dispositivo_hash)
  values ($1, dispositivo) on conflict do nothing;
  if not found then return; end if;

  insert into brazahub_private.limites_visitas (profissional_id, janela, origem, rede_hash)
  values ($1, minuto, dispositivo, rede_temporaria);

  update public.profissionais p
  set total_dispositivos = p.total_dispositivos + 1
  where p.id = $1;
end;
$$;

revoke all on function brazahub_private.contar_dispositivo_no_perfil(uuid, uuid) from public;
grant execute on function brazahub_private.contar_dispositivo_no_perfil(uuid, uuid) to anon, authenticated;

create or replace function public.registrar_visita_unica(profissional_id uuid, instalacao_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select brazahub_private.contar_dispositivo_no_perfil(profissional_id, instalacao_id);
end;

revoke all on function public.registrar_visita_unica(uuid, uuid) from public;
grant execute on function public.registrar_visita_unica(uuid, uuid) to anon, authenticated;

revoke execute on function public.registrar_visita_profissional(uuid) from public, anon, authenticated;
revoke execute on function brazahub_private.incrementar_visita_profissional(uuid) from public, anon, authenticated;
