# Portal AMENM — Gestão de Escalas e Secretaria

Aplicação para a **AMENM** (associação beneficente): gestão das **escalas de
voluntários do sábado** (colaborativa, em tempo real) e **cadastro de menores**
com geração de termo de autorização em PDF.

> **Dois modos de operação:**
> - **Online (Supabase):** colaboração real — o grupo do WhatsApp abre um link e
>   todos veem as vagas sendo assumidas ao vivo. Secretaria protegida por login.
> - **Local (sem Supabase):** funciona só no dispositivo, com `localStorage`.
>   Útil para teste/demo. A escala não é compartilhada entre dispositivos.

## Stack

- **React 18** + **Vite 5** (build estático para GitHub Pages)
- **Tailwind CSS 3** (mobile-first, contraste WCAG AA)
- **Supabase** (PostgreSQL + Auth + Realtime) — opcional, mas recomendado
- **jsPDF** (geração de PDF, carregado sob demanda)
- Persistência: Supabase quando configurado, senão `localStorage`

## Requisitos

- Node.js **18+** (testado com Node 20)
- npm 9+
- *(Para modo online)* uma conta gratuita no [Supabase](https://supabase.com)

## Instalação e desenvolvimento

```bash
npm install
npm run dev
```

Abra `http://localhost:5173/`. Sem `.env`, roda em **modo local** (localStorage).

## Build e preview locais

```bash
npm run build      # gera dist/
npm run preview    # serve o build
```

---

## Configurar o Supabase (modo online — recomendado)

Siga estes passos para habilitar a colaboração em tempo real.

### 1. Criar o projeto
1. Acesse [supabase.com](https://supabase.com) e crie uma conta (plano **FREE**).
2. Clique em **New Project**. Dê um nome (ex.: `amenm`), escolha a região mais
   próxima e uma senha forte para o banco. Aguarde o provisionamento (~2 min).

### 2. Criar as tabelas (rodar o schema)
1. No painel, vá em **SQL Editor → New query**.
2. Abra o arquivo `supabase/schema.sql` deste repositório, copie **todo** o
   conteúdo e cole no editor.
3. Clique em **Run**. Deve criar 3 tabelas (`escalas`, `atribuicoes`,
   `cadastros`) com as policies de segurança (RLS) e o Realtime habilitado.

### 3. Criar o usuário da liderança
1. Vá em **Authentication → Users → Add user**.
2. Digite o e-mail e senha da pessoa que vai acessar a Secretaria (ex.: o líder).
3. Marque "Auto Confirm User" para não precisar validar e-mail.

### 4. Obter as chaves e configurar o `.env`
1. Vá em **Settings → API**.
2. Copie:
   - **Project URL** (algo como `https://xxxxx.supabase.co`)
   - **anon public key** (uma string longa)
3. No projeto, copie `.env.example` para `.env` e preencha:
   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui
   ```
4. Reinicie o `npm run dev`.

> **Segurança:** a `anon key` é **feita para ser exposta** no front-end — a
> proteção real vem da **Row Level Security** (RLS) do banco, não do sigilo da
> chave. NUNCA use a `service_role key` no front-end.

### 5. Verificar
- A Aba Escalas deve mostrar um selo **"Ao vivo"** verde.
- O seletor de data (histórico) aparece no topo.
- A Secretaria pede login (e-mail/senha do passo 3).

---

## Funcionalidades

### 📅 Escalas de Sábado
- Cabeçalho com a data + barra de progresso (com ARIA).
- **Online:** selo "Ao vivo", atualizações em tempo real entre dispositivos.
- Cards por categoria: **Apoio & Logística**, **Liturgia**, **Pequenos Grupos**,
  **Geral** — cada função com **Assumir / Trocar / Liberar** vaga.
- **Gerar Texto para WhatsApp:** texto formatado (emojis + nomes) com cópia.
- **Compartilhar escala:** gera um link para o grupo.
- **Histórico** (online): navegar entre datas de escalas passadas/futuras.

### 📄 Secretaria (Documentos)
- **Protegida por login** (modo online) ou aberta (modo local).
- **Multi-cadastro** (CRUD): lista, editar, excluir, exportar CSV/JSON.
- **Geração real de PDF** do termo de autorização (com texto legal + assinatura).
- **Termo de autorização** com 6 seções, incluindo consentimento **LGPD**.
- Aviso visível sobre privacidade dos dados.

## Deploy para GitHub Pages

O `vite.config.js` usa `base` dinâmica (`/amenm/` em produção). Se o nome do
repositório mudar, atualize `base` em `vite.config.js`.

```bash
# 1. Criar repositório no GitHub (nome sugerido: amenm)
gh repo create DiegoSVBrito/amenm --public --source=. --remote=origin

# 2. Commit inicial
git add .
git commit -m "Projeto AMENM"
git branch -M main
git push -u origin main

# 3. Publicar no branch gh-pages
npm run deploy
```

Depois: **Settings → Pages → Branch: `gh-pages` / root**.

> **Importante para deploy com Supabase:** as variáveis `.env` **não vão para o
> build** automaticamente no GitHub Pages (é estático). Você tem duas opções:
> 1. Rodar `npm run build` localmente (com `.env` preenchido) e deployar o
>    `dist/` resultante (a chave fica embutida no JS).
> 2. Configurar GitHub Actions com as variáveis como *secrets* (avançado).
>
> Como a anon key é pública por design (protegida por RLS), embutir no build é
> aceitável.

## Estrutura

```
amenm/
├── supabase/schema.sql         # DDL + RLS + triggers + realtime
├── .env.example                # modelo de variáveis (copiar para .env)
├── src/
│   ├── lib/supabaseClient.js   # cliente Supabase + detecção de modo
│   ├── services/               # camada de dados (isola Supabase do app)
│   ├── hooks/                  # useEscala, useCadastros, useAuth, useLocalStorage
│   ├── components/             # UI reutilizável
│   ├── pages/                  # EscalasSabado, Secretaria
│   ├── data/categorias.js      # categorias/funções (estáticas)
│   └── utils/                  # escala, validações, termo, pdf (funções puras)
└── ...
```

## Segurança e LGPD

- **Dados de menores** (`cadastros`): acesso **somente autenticado** via RLS.
  Nunca expostos a usuários anônimos.
- **Escalas** (`escalas`, `atribuicoes`): leitura/escrita pública (necessário
  para colaboração sem login), mas com guardas (anônimo não pode mudar a data
  nem deletar escala).
- O termo de autorização é um **modelo** — revise com assessoria jurídica antes
  do uso oficial (nota visível no rodapé do PDF).

## Próximos passos (roadmap)

- [ ] Code-splitting do Supabase (lazy load) para reduzir bundle inicial.
- [ ] Assinatura digital por canvas no PDF.
- [ ] Magic link / OAuth (além de e-mail+senha).
- [ ] CI/CD via GitHub Actions.
- [ ] Limite anti-abuso na escala pública (ex.: por sessão).
