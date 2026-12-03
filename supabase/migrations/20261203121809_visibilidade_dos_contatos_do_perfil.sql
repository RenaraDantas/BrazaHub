alter table public.profissionais
  add column if not exists publicar_telefone boolean not null default true,
  add column if not exists publicar_email boolean not null default true;

grant update (publicar_telefone, publicar_email) on public.profissionais to authenticated;

alter table public.catalogo_profissionais
  alter column telefone drop not null,
  alter column email drop not null;

create or replace function brazahub_private.preencher_detalhes_publicos()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  mostrar_telefone boolean;
  mostrar_email boolean;
begin
  select
    case when p.publicar_endereco then concat_ws(', ', p.rua, p.cidade, p.postcode) end,
    p.publicar_galeria,
    p.publicar_telefone,
    p.publicar_email
  into new.endereco_publico, new.galeria_publica, mostrar_telefone, mostrar_email
  from public.profissionais p
  where p.id = new.id;

  new.galeria_publica := coalesce(new.galeria_publica, false);
  if mostrar_telefone is distinct from true then new.telefone := null; end if;
  if mostrar_email is distinct from true then new.email := null; end if;
  return new;
end;
$$;

drop trigger if exists brazahub_atualizar_visibilidade_do_perfil on public.profissionais;
create trigger brazahub_atualizar_visibilidade_do_perfil
after update of publicar_endereco, publicar_galeria, publicar_telefone, publicar_email on public.profissionais
for each row
when (old.publicar_endereco is distinct from new.publicar_endereco or
      old.publicar_galeria is distinct from new.publicar_galeria or
      old.publicar_telefone is distinct from new.publicar_telefone or
      old.publicar_email is distinct from new.publicar_email)
execute function brazahub_private.atualizar_anuncio_do_perfil();
