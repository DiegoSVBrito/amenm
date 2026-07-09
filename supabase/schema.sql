-- ============================================================================
-- AMENM — Schema do banco (Supabase / PostgreSQL)
-- ============================================================================
-- Rode este arquivo no SQL Editor do Supabase (Dashboard → SQL → New query).
-- É idempotente: pode rodar mais de uma vez sem quebrar (usa DROP ... IF EXISTS
-- e CREATE OR REPLACE).
--
-- Modelo:
--   escalas       — um sábado (data, status, observações)
--   atribuicoes   — 1 linha por função dentro de uma escala (permite realtime
--                   granular e concorrência controlada por linha)
--   cadastros     — menores (DADOS SENSÍVEIS — LGPD). Só autenticado acessa.
--
-- Categorias/funções (11 IDs: lanche, limpeza, louvor, ministeracao,
-- meninos-11, meninas-11, meninos-17, meninas-17, maes, jovens-adultos,
-- brincadeiras) ficam definidas no front-end (src/data/categorias.js), são
-- estáticas e raramente mudam.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Extensão para geração de UUIDs
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Função utilitária: atualiza updated_at automaticamente
-- ----------------------------------------------------------------------------
create or replace function public.atualiza_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tabela ESCALAS (pública: leitura/escrita anônima permitida via RLS)
-- ----------------------------------------------------------------------------
drop table if exists public.atribuicoes cascade;
drop table if exists public.escalas cascade;

create table public.escalas (
  id           uuid primary key default gen_random_uuid(),
  data         date not null unique,           -- a data do sábado (única por dia)
  status       text not null default 'aberta'
               check (status in ('aberta', 'fechada', 'cancelada')),
  observacoes  text,                           -- anotações livres do líder
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.escalas is
  'Escalas de voluntários por sábado. Leitura/escrita pública (RLS).';

create index idx_escalas_data on public.escalas (data);

create trigger trg_escalas_updated_at
  before update on public.escalas
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Tabela ATRIBUICOES (pública: leitura/escrita anônima permitida via RLS)
-- ----------------------------------------------------------------------------
create table public.atribuicoes (
  id          uuid primary key default gen_random_uuid(),
  escala_id   uuid not null references public.escalas(id) on delete cascade,
  funcao_id   text not null,                   -- ex.: 'lanche', 'louvor'
  voluntario  text,                            -- null = vaga aberta
  updated_at  timestamptz not null default now(),
  unique (escala_id, funcao_id)                -- uma atribuição por função/escala
);

comment on table public.atribuicoes is
  'Atribuições de voluntários por função em uma escala. Realtime público.';

create index idx_atribuicoes_escala on public.atribuicoes (escala_id);
create index idx_atribuicoes_funcao on public.atribuicoes (funcao_id);

create trigger trg_atribuicoes_updated_at
  before update on public.atribuicoes
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Tabela CADASTROS (SENSÍVEL — LGPD — só autenticado acessa)
-- ----------------------------------------------------------------------------
drop table if exists public.cadastros cascade;

create table public.cadastros (
  id                   uuid primary key default gen_random_uuid(),
  nome_crianca         text not null,
  data_nascimento      date not null,
  possui_alergia       boolean not null default false,
  qual_alergia         text,
  nome_responsavel     text not null,
  telefone             text not null,
  endereco             text not null,
  contato_emergencia   text not null,
  autoriza             boolean not null,       -- autorização de participação
  consentimento_dados  boolean not null,       -- consentimento LGPD
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- Constraints de integridade
  constraint chk_autoriza check (autoriza = true),
  constraint chk_consentimento check (consentimento_dados = true),
  constraint chk_alergia check (
    (possui_alergia = false) or (qual_alergia is not null and qual_alergia <> '')
  )
);

comment on table public.cadastros is
  'CADASTROS DE MENORES — DADOS SENSÍVEIS (LGPD). Acesso somente autenticado.';

create index idx_cadastros_criado on public.cadastros (created_at desc);

create trigger trg_cadastros_updated_at
  before update on public.cadastros
  for each row execute function public.atualiza_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) — a barreira crítica
-- ----------------------------------------------------------------------------

-- Habilita RLS em todas as tabelas
alter table public.escalas      enable row level security;
alter table public.atribuicoes  enable row level security;
alter table public.cadastros    enable row level security;

-- ===== ESCALAS =====
-- Qualquer um (anônimo ou autenticado) pode LER escalas.
drop policy if exists "escalas_select_publico" on public.escalas;
create policy "escalas_select_publico" on public.escalas
  for select to anon, authenticated using (true);

-- Qualquer um pode CRIAR uma escala (líder cria sem estar logado).
drop policy if exists "escalas_insert_publico" on public.escalas;
create policy "escalas_insert_publico" on public.escalas
  for insert to anon, authenticated with check (true);

-- Qualquer um pode ATUALIZAR status/observações (ex.: fechar escala).
-- A coluna `data` é imutável por anônimos (proteção contra abuso) via guardião
-- abaixo; aqui permitimos o UPDATE em si.
drop policy if exists "escalas_update_publico" on public.escalas;
create policy "escalas_update_publico" on public.escalas
  for update to anon, authenticated using (true) with check (true);

-- Só autenticado pode DELETAR uma escala (evita vandalismo anônimo).
drop policy if exists "escalas_delete_autenticado" on public.escalas;
create policy "escalas_delete_autenticado" on public.escalas
  for delete to authenticated using (true);

-- ===== ATRIBUICOES =====
-- Leitura pública: todos veem as vagas (essencial para colaboração).
drop policy if exists "atribuicoes_select_publico" on public.atribuicoes;
create policy "atribuicoes_select_publico" on public.atribuicoes
  for select to anon, authenticated using (true);

-- Inserção pública: criar a atribuição inicial de uma função (vaga aberta).
drop policy if exists "atribuicoes_insert_publico" on public.atribuicoes;
create policy "atribuicoes_insert_publico" on public.atribuicoes
  for insert to anon, authenticated with check (true);

-- Atualização pública: assumir/trocar/liberar vaga (coração da colaboração).
drop policy if exists "atribuicoes_update_publico" on public.atribuicoes;
create policy "atribuicoes_update_publico" on public.atribuicoes
  for update to anon, authenticated using (true) with check (true);

-- Exclusão só autenticada (atribuições são gerenciadas pela app, raramente
-- deletadas — liberar vaga = UPDATE voluntario = null, não DELETE).
drop policy if exists "atribuicoes_delete_autenticado" on public.atribuicoes;
create policy "atribuicoes_delete_autenticado" on public.atribuicoes
  for delete to authenticated using (true);

-- ===== CADASTROS (LGPD — somente autenticado) =====
-- NENHUM acesso anônimo. Dados de menores jamais expostos publicamente.
drop policy if exists "cadastros_select_autenticado" on public.cadastros;
create policy "cadastros_select_autenticado" on public.cadastros
  for select to authenticated using (true);

drop policy if exists "cadastros_insert_autenticado" on public.cadastros;
create policy "cadastros_insert_autenticado" on public.cadastros
  for insert to authenticated with check (true);

drop policy if exists "cadastros_update_autenticado" on public.cadastros;
create policy "cadastros_update_autenticado" on public.cadastros
  for update to authenticated using (true) with check (true);

drop policy if exists "cadastros_delete_autenticado" on public.cadastros;
create policy "cadastros_delete_autenticado" on public.cadastros
  for delete to authenticated using (true);

-- ----------------------------------------------------------------------------
-- 6. GUARDIÃO: impede anônimo de alterar a `data` de uma escala
-- ----------------------------------------------------------------------------
-- A RLS permite UPDATE, mas queremos proteger a `data` contra alteração por
-- anônimos (evita vandalismo). Usamos um trigger BEFORE UPDATE que bloqueia a
-- mudança de data quando o usuário não está autenticado.
create or replace function public.bloqueia_mudanca_data_escala()
returns trigger
language plpgsql
as $$
begin
  -- auth.uid() retorna null para anônimos; não-null para autenticados.
  -- Se anônimo e tentou mudar a data, rejeita (mantém a data antiga).
  if auth.uid() is null and new.data is distinct from old.data then
    new.data := old.data;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guardiao_data_escala on public.escalas;
create trigger trg_guardiao_data_escala
  before update on public.escalas
  for each row execute function public.bloqueia_mudanca_data_escala();

-- ----------------------------------------------------------------------------
-- 7. REALTIME — habilita publicação das tabelas colaborativas
-- ----------------------------------------------------------------------------
-- Faz com que mudanças em escalas/atribuicoes disparem eventos para o front
-- (subscribe). Cadastros NÃO entra no realtime (dado sensível, não há motivo
-- para push de mudanças de menores em tempo real).
do $$
begin
  -- Adiciona as tabelas à publicação supabase_realtime (criada por padrão).
  alter publication supabase_realtime add table public.escalas;
exception
  when duplicate_object then null;  -- já adicionada, ignora
  when others then
    -- Se a publicação não existir (projeto novo), cria.
    begin
      create publication supabase_realtime for table public.escalas, table public.atribuicoes;
    exception when others then null;
    end;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.atribuicoes;
exception
  when duplicate_object then null;
  when others then null;
end $$;

-- ----------------------------------------------------------------------------
-- 8. SEED OPCIONAL — cria a escala do próximo sábado + atribuições vazias
-- ----------------------------------------------------------------------------
-- Descomente e rode se quiser popular uma escala inicial de teste.
-- Obs.: a app cria escalas automaticamente sob demanda, então isto é opcional.

-- insert into public.escalas (data, status)
-- values (date_trunc('week', now()) + interval '5 days', 'aberta')
-- on conflict (data) do nothing;
--
-- insert into public.atribuicoes (escala_id, funcao_id, voluntario)
-- select e.id, f.funcao_id, null
-- from public.escalas e
-- cross join (values
--   ('lanche'), ('limpeza'), ('louvor'), ('ministeracao'),
--   ('meninos-11'), ('meninas-11'), ('meninos-17'), ('meninas-17'),
--   ('maes'), ('jovens-adultos'), ('brincadeiras')
-- ) as f(funcao_id)
-- on conflict (escala_id, funcao_id) do nothing;

-- ============================================================================
-- FIM. Para verificar: rode \dt no SQL editor e confira as 3 tabelas.
-- Para testar RLS: tente um SELECT anônimo em cadastros (deve falhar).
-- ============================================================================
