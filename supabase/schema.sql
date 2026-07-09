-- ============================================================================
-- AMENM — Schema do banco (Supabase / PostgreSQL) — VERSÃO SEGURA
-- ============================================================================
-- Rode este arquivo no SQL Editor do Supabase (Dashboard → SQL → New query).
-- É idempotente: pode rodar mais de uma vez sem quebrar.
--
-- ALTERAÇÕES DE SEGURANÇA vs versão anterior:
--   1. Tabela `autores` (whitelist de e-mails autorizados a ver cadastros).
--   2. RLS de `cadastros` agora verifica `auth.jwt()->>'email' IN (SELECT ...)`
--      em vez de `using(true)`. Só liderança autorizada acessa dados de menores.
--   3. Política de auditoria pronta (tabela + trigger) — LGPD Art. 37.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Função: atualiza updated_at
-- ----------------------------------------------------------------------------
create or replace function public.atualiza_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- ----------------------------------------------------------------------------
-- 2. Tabela AUTORES (whitelist de quem pode acessar cadastros de menores)
-- ----------------------------------------------------------------------------
drop table if exists public.autores cascade;
create table public.autores (
  email text primary key,
  papel text not null default 'lideranca'
    check (papel in ('lideranca','secretaria','admin')),
  criado_em timestamptz not null default now()
);
comment on table public.autores is
  'Whitelist de e-mails autorizados a acessar cadastros de menores (LGPD).';

-- FUNÇÃO auxiliar: o e-mail do usuário atual está na whitelist?
create or replace function public.autorizado()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.autores a
    where a.email = auth.jwt() ->> 'email'
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. ESCALAS (pública para colaboração — leitura/escrita sem login)
-- ----------------------------------------------------------------------------
drop table if exists public.atribuicoes cascade;
drop table if exists public.escalas cascade;

create table public.escalas (
  id uuid primary key default gen_random_uuid(),
  data date not null unique,
  status text not null default 'aberta' check (status in ('aberta','fechada','cancelada')),
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_escalas_data on public.escalas (data);
create trigger trg_escalas_updated_at before update on public.escalas
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ATRIBUICOES (pública — voluntário assume vaga)
-- ----------------------------------------------------------------------------
create table public.atribuicoes (
  id uuid primary key default gen_random_uuid(),
  escala_id uuid not null references public.escalas(id) on delete cascade,
  funcao_id text not null,
  voluntario text,
  updated_at timestamptz not null default now(),
  unique (escala_id, funcao_id)
);
create index idx_atribuicoes_escala on public.atribuicoes (escala_id);
create trigger trg_atribuicoes_updated_at before update on public.atribuicoes
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 5. CADASTROS (DADOS SENSÍVEIS DE MENORES — LGPD Art. 14)
-- ----------------------------------------------------------------------------
drop table if exists public.cadastros cascade;
create table public.cadastros (
  id uuid primary key default gen_random_uuid(),
  nome_crianca text not null,
  data_nascimento date not null,
  possui_alergia boolean not null default false,
  qual_alergia text,
  nome_responsavel text not null,
  telefone text not null,
  endereco text not null,
  contato_emergencia text not null,
  autoriza boolean not null,
  consentimento_dados boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_autoriza check (autoriza = true),
  constraint chk_consentimento check (consentimento_dados = true),
  constraint chk_alergia check (
    (possui_alergia = false) or (qual_alergia is not null and qual_alergia <> '')
  )
);
create index idx_cadastros_criado on public.cadastros (created_at desc);
create trigger trg_cadastros_updated_at before update on public.cadastros
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 6. AUDITORIA (LGPD Art. 37 — registro de acessos a dados sensíveis)
-- ----------------------------------------------------------------------------
drop table if exists public.auditoria_cadastros cascade;
create table public.auditoria_cadastros (
  id bigint generated always as identity primary key,
  acao text not null,              -- 'INSERT' | 'UPDATE' | 'DELETE' | 'SELECT'
  registro_id uuid,                -- id do cadastro afetado
  usuario_email text,              -- quem fez
  detalhe jsonb,                   -- mudanças (old/new)
  criado_em timestamptz not null default now()
);
comment on table public.auditoria_cadastros is
  'Trilha de auditoria de acessos a cadastros de menores (LGPD Art. 37).';

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY — a barreira crítica
-- ----------------------------------------------------------------------------
alter table public.escalas      enable row level security;
alter table public.atribuicoes  enable row level security;
alter table public.cadastros    enable row level security;
alter table public.autores      enable row level security;
alter table public.auditoria_cadastros enable row level security;

-- ===== ESCALAS (colaboração pública, write guardado) =====
drop policy if exists "esc_select" on public.escalas;
create policy "esc_select" on public.escalas for select to anon, authenticated using (true);
drop policy if exists "esc_insert" on public.escalas;
create policy "esc_insert" on public.escalas for insert to anon, authenticated with check (true);
drop policy if exists "esc_update" on public.escalas;
create policy "esc_update" on public.escalas for update to anon, authenticated using (true) with check (true);
drop policy if exists "esc_delete" on public.escalas;
create policy "esc_delete" on public.escalas for delete to authenticated using (true);

-- ===== ATRIBUICOES (colaboração pública) =====
drop policy if exists "atr_select" on public.atribuicoes;
create policy "atr_select" on public.atribuicoes for select to anon, authenticated using (true);
drop policy if exists "atr_insert" on public.atribuicoes;
create policy "atr_insert" on public.atribuicoes for insert to anon, authenticated with check (true);
drop policy if exists "atr_update" on public.atribuicoes;
create policy "atr_update" on public.atribuicoes for update to anon, authenticated using (true) with check (true);
drop policy if exists "atr_delete" on public.atribuicoes;
create policy "atr_delete" on public.atribuicoes for delete to authenticated using (true);

-- ===== AUTORES (whitelist) — só admin/liderança lê; só admin edita =====
drop policy if exists "aut_select" on public.autores;
create policy "aut_select" on public.autores for select to authenticated
  using (public.autorizado());
drop policy if exists "aut_modify" on public.autores;
create policy "aut_modify" on public.autores for all to authenticated
  using (public.autorizado()) with check (public.autorizado());

-- ===== CADASTROS (LGPD — SÓ whitelist) =====
-- Alteração crítica: antes era using(true). Agora exige estar na whitelist.
drop policy if exists "cad_select" on public.cadastros;
create policy "cad_select" on public.cadastros for select to authenticated
  using (public.autorizado());
drop policy if exists "cad_insert" on public.cadastros;
create policy "cad_insert" on public.cadastros for insert to authenticated
  with check (public.autorizado());
drop policy if exists "cad_update" on public.cadastros;
create policy "cad_update" on public.cadastros for update to authenticated
  using (public.autorizado()) with check (public.autorizado());
drop policy if exists "cad_delete" on public.cadastros;
create policy "cad_delete" on public.cadastros for delete to authenticated
  using (public.autorizado());

-- ===== AUDITORIA — só leitura pela whitelist; insert via trigger (security definer) =====
drop policy if exists "aud_select" on public.auditoria_cadastros;
create policy "aud_select" on public.auditoria_cadastros for select to authenticated
  using (public.autorizado());
-- INSERT só via função de trigger (security definer); usuários não inserem direto.

-- ----------------------------------------------------------------------------
-- 8. GUARDIÃO: anônimo não muda a `data` da escala
-- ----------------------------------------------------------------------------
create or replace function public.bloqueia_mudanca_data_escala()
returns trigger language plpgsql as $$
begin
  if auth.uid() is null and new.data is distinct from old.data then
    new.data := old.data;
  end if;
  return new;
end; $$;
drop trigger if exists trg_guardiao_data_escala on public.escalas;
create trigger trg_guardiao_data_escala before update on public.escalas
  for each row execute function public.bloqueia_mudanca_data_escala();

-- ----------------------------------------------------------------------------
-- 9. TRIGGER DE AUDITORIA em cadastros (registra quem mexeu — LGPD Art. 37)
-- ----------------------------------------------------------------------------
create or replace function public.registrar_auditoria_cad()
returns trigger language plpgsql security definer as $$
begin
  insert into public.auditoria_cadastros (acao, registro_id, usuario_email, detalhe)
  values (
    TG_OP,
    coalesce(new.id, old.id),
    auth.jwt() ->> 'email',
    case
      when TG_OP = 'UPDATE' then jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new))
      when TG_OP = 'DELETE' then to_jsonb(old)
      else to_jsonb(new)
    end
  );
  return coalesce(new, old);
end; $$;
drop trigger if exists trg_aud_cadastros on public.cadastros;
create trigger trg_aud_cadastros
  after insert or update or delete on public.cadastros
  for each row execute function public.registrar_auditoria_cad();

-- ----------------------------------------------------------------------------
-- 10. REALTIME (escalas/atribuicoes; cadastros NÃO — dado sensível)
-- ----------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.escalas;
exception when duplicate_object then null; when others then
  begin create publication supabase_realtime for table public.escalas, table public.atribuicoes;
  exception when others then null; end;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.atribuicoes;
exception when duplicate_object then null; when others then null;
end $$;

-- ----------------------------------------------------------------------------
-- 11. SEED — cadastrar o(s) e-mail(s) autorizado(s) da liderança
-- ----------------------------------------------------------------------------
-- IMPORTANTE: troque pelo e-mail real do líder criado em Authentication → Users.
insert into public.autores (email, papel) values
  ('santiagoariel@gmail.com', 'admin')
on conflict (email) do nothing;
-- Para autorizar mais pessoas, adicione linhas:
-- insert into public.autores (email, papel) values ('outrapessoa@email.com','secretaria');

-- ============================================================================
-- FIM.
-- Checklist pós-execução:
--   1. Dashboard → Authentication → Providers → Email → DESLIGAR "Allow new users to sign up"
--   2. Verificar que autores tem o(s) e-mail(s) correto(s): select * from autores;
--   3. Testar: tentar ler cadastros com conta NÃO autorizada (deve retornar vazio).
-- ============================================================================
