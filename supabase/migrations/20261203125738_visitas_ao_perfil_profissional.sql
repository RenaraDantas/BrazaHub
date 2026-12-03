alter table public.profissionais
  add column if not exists total_visitas bigint not null default 0
  check (total_visitas >= 0);

create table if not exists brazahub_private.limites_visitas (
  profissional_id uuid not null references public.profissionais(id) on delete cascade,
  janela timestamptz not null,
  origem bytea not null,
  primary key (profissional_id, janela, origem)
);

create index if not exists limites_visitas_janela_idx
  on brazahub_private.limites_visitas (janela);

create table if not exists brazahub_private.chave_visitas (
  unica boolean primary key default true check (unica),
  segredo uuid not null default gen_random_uuid()
);

insert into brazahub_private.chave_visitas (unica) values (true) on conflict do nothing;
alter table brazahub_private.limites_visitas enable row level security;
alter table brazahub_private.chave_visitas enable row level security;
revoke all on brazahub_private.limites_visitas, brazahub_private.chave_visitas from public, anon, authenticated;

create or replace function brazahub_private.incrementar_visita_profissional(profissional_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  minuto timestamptz := date_trunc('minute', statement_timestamp());
  cabecalhos jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  rede text := cabecalhos ->> 'cf-connecting-ip';
  origem_chave bytea;
begin
  perform 1 from public.profissionais p
  where p.id = $1 and exists (
    select 1 from public.catalogo_profissionais c where c.id = p.id
  ) for no key update;
  if not found then return; end if;

  -- Os registros temporários têm apenas chaves por minuto. Nenhum IP é guardado.
  delete from brazahub_private.limites_visitas l where l.janela < minuto - interval '1 minute';
  if (select count(*) from brazahub_private.limites_visitas l
      where l.profissional_id = $1 and l.janela = minuto) >= 20 then
    return;
  end if;

  select sha256(convert_to(k.segredo::text || ':' || minuto::text || ':' ||
    coalesce(auth.uid()::text, nullif(left(rede, 64), ''), 'anonimo'), 'UTF8'))
    into strict origem_chave
    from brazahub_private.chave_visitas k where k.unica;

  insert into brazahub_private.limites_visitas (profissional_id, janela, origem)
  values ($1, minuto, origem_chave) on conflict do nothing;
  if not found then return; end if;

  update public.profissionais p
  set total_visitas = p.total_visitas + 1
  where p.id = $1;
end;
$$;

revoke all on function brazahub_private.incrementar_visita_profissional(uuid) from public;
grant execute on function brazahub_private.incrementar_visita_profissional(uuid) to anon, authenticated;

create or replace function public.registrar_visita_profissional(profissional_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select brazahub_private.incrementar_visita_profissional(profissional_id);
end;

revoke all on function public.registrar_visita_profissional(uuid) from public;
grant execute on function public.registrar_visita_profissional(uuid) to anon, authenticated;
