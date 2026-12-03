# Configuração do Supabase

## 1. Criar o projeto

Crie um projeto no Supabase e, em **Project Settings → API**, copie:

- Project URL
- anon/public key
- service_role key

Adicione as chaves ao arquivo local `.env.local` na raiz do WTI HUB:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY
```

Use a **Project URL** exibida nas configurações do Supabase, sem acrescentar `/rest/v1` (o SDK adiciona esse caminho automaticamente).

`SUPABASE_SERVICE_ROLE_KEY` é secreta: nunca use o prefixo `NEXT_PUBLIC_`, não a publique nem a envie aos jogadores. O `.gitignore` exclui arquivos `.env*`, com exceção do `.env.example`.

## 2. Criar tabelas e dados

No **SQL Editor** do Supabase, execute uma vez cada arquivo, nesta ordem:

1. `supabase/schema.sql`
2. `supabase/migrations/202612010001_singles_championship.sql`
3. `supabase/migrations/202612020001_server_state_and_realtime.sql`
4. `supabase/migrations/202612030001_custom_accounts_and_knockout_bracket.sql`
5. `supabase/migrations/202612030002_registration_and_team_sync.sql`
6. `supabase/seed.sql`

As migrations não devem ser executadas fora dessa ordem. Se uma execução falhar, corrija a causa e confira o estado do banco antes de repetir instruções SQL.

## 3. Gerar as contas dos treinadores

Na raiz do projeto, rode:

```powershell
npm run seed:users
```

O script pergunta qual conta será admin e gera senhas iniciais para Raziel, Gabriel, Toiso, Ju, Fritz e Pedrão que ainda não possuam senha. Guarde e entregue cada senha ao jogador correspondente; elas são exibidas uma única vez e não são gravadas em arquivo. O script não redefine senhas já existentes.

O login do site usa essas contas próprias da tabela `public.users`; não usa Supabase Auth. As senhas são armazenadas como hashes scrypt.

## 4. Iniciar e testar localmente

Reinicie o servidor Next.js depois de salvar `.env.local` e abra `/login`. Entre com uma conta; a conta admin segue para `/admin`, e as demais para a Copa. O admin pode abrir inscrições na liga ativa. Cada jogador autenticado pode se inscrever; com seis vagas preenchidas, o admin sorteia a chave.

Os times do Team Builder continuam salvos no navegador e são enviados ao Supabase somente quando o jogador está autenticado e a liga está ativa. A chave congela os times no momento do sorteio.

Ainda é necessário validar o fluxo no projeto Supabase real depois da configuração. Até lá, build e checagens locais não comprovam que as tabelas, policies, RPCs, credenciais e publicação Realtime estão corretas no banco remoto.
