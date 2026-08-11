# GL Finance — Web App (Fase 2)

Plataforma financeira que conecta Empresário, Contador e BPO Financeiro num só
lugar. Este repositório contém o resultado da **Fase 2**: biblioteca de
componentes, autenticação, multi-tenant (empresas + papéis), shell da
aplicação (sidebar/header/drawer mobile) e as telas de Configurações
(Empresa e Usuários). Não há módulo financeiro ainda — isso é a Fase 3.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19
- Tailwind CSS v4 (tokens em `app/globals.css`, `@theme inline`)
- Radix UI + class-variance-authority (componentes em `components/ui`)
- Lucide React (ícones)
- Supabase (Auth + Postgres com Row-Level Security)
- Zod (validação de formulários/Server Actions)

## Como rodar localmente

### 1. Pré-requisitos

- Node.js 20+
- Uma instância do Supabase (gratuita em [supabase.com](https://supabase.com))

### 2. Instalar dependências

```bash
npm install
```

### 3. Criar o projeto no Supabase e rodar a migration

No painel do Supabase, abra o **SQL Editor** e execute o conteúdo de
`supabase/migrations/0001_init.sql`. Essa migration cria:

- `profiles` (espelha `auth.users` com nome/e-mail públicos)
- `organizacoes` (empresas) e `memberships` (usuário × empresa × papel)
- as políticas de RLS que isolam cada empresa
- a função `criar_organizacao` (RPC `security definer`), usada para criar
  empresa + membership de owner numa transação só — criação direta nas
  tabelas fica bloqueada de propósito, forçando a passagem por essa RPC

Se preferir, use a CLI do Supabase (`supabase db push`) apontando para o
projeto já com o link configurado.

### 4. Variáveis de ambiente

Crie um arquivo `.env.local` na raiz com:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`: em
  **Project Settings → API** no painel do Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: mesma tela, **nunca** exponha com prefixo
  `NEXT_PUBLIC_` nem no client — é usada só em `lib/supabase/admin.ts`,
  dentro de Server Actions, para convidar usuários (`auth.admin.inviteUserByEmail`).
- `NEXT_PUBLIC_SITE_URL`: usada para montar os links de e-mail (redefinir
  senha, convite). Em produção, aponte para o domínio real.

No painel do Supabase, em **Authentication → URL Configuration**, adicione
`http://localhost:3000/**` (e o domínio de produção, quando existir) na lista
de Redirect URLs — senão os links de convite/recuperação de senha não voltam
para o app.

### 5. Rodar

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). A rota raiz redireciona
para `/login` (sem sessão) ou `/selecionar-empresa` (com sessão).

### Outros comandos

```bash
npm run build   # build de produção
npm run lint    # ESLint
npx tsc --noEmit  # typecheck
```

## O que está implementado nesta fase

- **Autenticação** — cadastro, login, recuperação de senha, nova senha,
  logout. Sessão via cookies (`@supabase/ssr`), renovada a cada request em
  `proxy.ts` (convenção do Next.js 16, substitui o antigo `middleware.ts`).
- **Multi-tenant** — cada empresa vive em `/[empresaId]/...`. Toda página
  autenticada revalida no servidor se o usuário tem acesso àquela empresa
  (`requireEmpresaAccess`, retorna 404 — não 403 — para não confirmar a
  existência da empresa a quem não tem acesso).
- **Permissões** — matriz única em `lib/permissions/matrix.ts`, com 7 papéis
  (owner, admin, contador, bpo, empresário, financeiro, visualização).
  Consumida tanto na interface (esconder/desabilitar) quanto nas Server
  Actions (bloquear de verdade) — a regra de ouro do projeto é que esconder
  um botão no front nunca é proteção real.
- **Onboarding** — criar primeira empresa, selecionar entre várias (se o
  usuário tiver acesso a mais de uma).
- **Shell da aplicação** — sidebar fixa (desktop/tablet), drawer de tela
  cheia no mobile (não é menu inferior fixo — decisão explícita da Fase 2),
  seletor de empresa, menu do usuário.
- **Dashboard** — só o shell e o estado vazio ("Seu dashboard financeiro
  aparecerá aqui."). Nenhum dado fictício — isso fica para quando o módulo
  financeiro (Fase 3) existir de verdade.
- **Configurações → Empresa** — editar razão social/nome fantasia/CNPJ
  (owner/admin).
- **Configurações → Usuários** — listar membros, convidar por e-mail com um
  papel, alterar papel (owner), remover (owner/admin).
- **Navegação progressiva** — `lib/nav-items.ts` só lista o que já existe
  (Dashboard, Configurações). Nada de "Em construção": cada módulo novo
  entra na navegação quando for implementado.
- **Dark mode preparado, não ativado** — todos os tokens de cor em
  `app/globals.css` são variáveis semânticas (`--color-*`) consumidas via
  Tailwind. Existe um bloco `[data-theme="dark"]` com os valores escuros já
  definidos, mas nenhum componente lê `data-theme` ainda — quando o dark mode
  entrar no roadmap, basta ligar o toggle, sem reescrever componente nenhum.

## Convite de usuários — como funciona

`convidarUsuarioAction` usa o client admin (service role) só para localizar
ou criar o usuário no Supabase Auth (`inviteUserByEmail`, que dispara o
e-mail de convite). A membership em si é gravada com o client normal (sujeito
à RLS), então a policy "owner ou admin convidam novos membros" continua
valendo como segunda camada, além do `podeExecutar` verificado na Action.

A membership entra com `status = 'convidado'`. Hoje isso só aparece como o
badge "Convite pendente" na lista — não há ainda uma tela de "aceitar
convite" que mude o status para `ativo` no primeiro login. Ficou fora do
escopo desta fase; é um bom próximo passo antes de abrir convites para
usuários reais.

## Limitações conhecidas desta entrega

- **Não foi testado contra um projeto Supabase real.** Este ambiente de
  desenvolvimento não tem acesso a um projeto Supabase de verdade nem a
  fonts.googleapis.com — o código segue os padrões documentados do
  `@supabase/ssr` e do Next.js 16, `npx tsc --noEmit`, `npm run lint` e
  `npm run build` passam limpos, mas a validação final end-to end (criar
  conta, confirmar e-mail, convidar alguém de verdade) precisa acontecer com
  credenciais reais.
- Não existe ainda uma tela de aceitar convite (ver seção acima).
- MFA foi deliberadamente adiado (decisão da Fase 2).
- Dark mode: tokens prontos, toggle não implementado (decisão da Fase 2).
- Nenhum módulo financeiro (contas a pagar/receber, fluxo de caixa, DRE,
  documentos, Open Finance, NF-e, Conta Azul, IA, WhatsApp, billing, API
  pública) — tudo isso é Fase 3 em diante, propositalmente fora deste
  entregável.

## Estrutura de pastas

```
app/
  (auth)/            login, cadastro, recuperar-senha, nova-senha
  (onboarding)/      selecionar-empresa, nova-empresa
  (app)/[empresaId]/ dashboard, configuracoes/{empresa,usuarios}
components/
  ui/                biblioteca de componentes (botão, input, dialog, drawer...)
  shell/             sidebar, header, drawer mobile, seletor de empresa, logo
  configuracoes/     formulário de empresa, lista de usuários, convite
lib/
  actions/           Server Actions (auth, empresas, usuários)
  data/               leitura de dados (empresas, perfil, usuários) — cache()
  permissions/        matriz de permissões
  supabase/            clients (browser, server, admin) + middleware de sessão
  validation/         schemas Zod
supabase/migrations/  SQL (schema + RLS + RPC de criação de empresa)
types/database.ts      tipos do banco (troque pelo gerado via supabase CLI)
```
