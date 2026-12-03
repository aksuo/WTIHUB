import { randomBytes, scryptSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createClient } from '@supabase/supabase-js';

const players = ['raziel', 'gabriel', 'toiso', 'ju', 'fritz', 'pedrao'];

async function loadLocalEnvironment() {
  try {
    const contents = await readFile(new URL('../.env.local', import.meta.url), 'utf8');
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = scryptSync(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$32768$8$1$${salt.toString('base64url')}$${derivedKey.toString('base64url')}`;
}

await loadLocalEnvironment();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local primeiro.');
}

let parsedSupabaseUrl;
try {
  parsedSupabaseUrl = new URL(supabaseUrl);
} catch {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL precisa ser a Project URL válida do Supabase.');
}
if (parsedSupabaseUrl.pathname !== '/' || parsedSupabaseUrl.search || parsedSupabaseUrl.hash) {
  throw new Error(
    'NEXT_PUBLIC_SUPABASE_URL deve conter somente a Project URL (ex.: https://seu-projeto.supabase.co), sem /rest/v1 nem outros caminhos.'
  );
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { data: accounts, error: readError } = await supabase
  .from('users')
  .select('id, username, password_hash')
  .in('username', players);
if (readError) throw readError;

const accountsByUsername = new Map((accounts ?? []).map((account) => [account.username, account]));
const missing = players.filter((username) => !accountsByUsername.has(username));
if (missing.length > 0) {
  throw new Error(`Execute supabase/seed.sql primeiro; faltam as contas: ${missing.join(', ')}.`);
}

const rl = createInterface({ input: stdin, output: stdout });
const adminAnswer = (await rl.question('Qual usuário será admin? (vazio mantém os atuais): '))
  .trim()
  .toLowerCase();
if (adminAnswer && !players.includes(adminAnswer)) {
  rl.close();
  throw new Error(`Admin inválido. Escolha um destes: ${players.join(', ')}.`);
}

const newCredentials = [];
for (const username of players) {
  const account = accountsByUsername.get(username);
  if (account.password_hash) continue;

  const password = randomBytes(12).toString('base64url');
  const { error } = await supabase
    .from('users')
    .update({ password_hash: hashPassword(password) })
    .eq('id', account.id);
  if (error) {
    rl.close();
    throw error;
  }
  newCredentials.push({ username, password });
}

if (adminAnswer) {
  const admin = accountsByUsername.get(adminAnswer);
  const { error } = await supabase.from('users').update({ role: 'admin' }).eq('id', admin.id);
  if (error) {
    rl.close();
    throw error;
  }
}

rl.close();
if (newCredentials.length === 0) {
  console.log('As seis contas já têm senha. Nenhuma senha foi alterada.');
} else {
  console.log('\nCredenciais iniciais (mostradas uma única vez):');
  for (const credential of newCredentials) {
    console.log(`${credential.username}: ${credential.password}`);
  }
  console.log('Envie cada senha ao jogador correspondente e não salve este terminal em logs.');
}
