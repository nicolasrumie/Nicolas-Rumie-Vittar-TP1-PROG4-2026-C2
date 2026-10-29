const fs = require('fs');
const path = require('path');

// Cargar variables desde .env si existe
const envPath = path.resolve(__dirname, '../.env');
let supabaseUrl = process.env.SUPABASE_URL || '';
let supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      if (key === 'SUPABASE_URL' && !supabaseUrl) supabaseUrl = val;
      if (key === 'SUPABASE_ANON_KEY' && !supabaseAnonKey) supabaseAnonKey = val;
    }
  });
}

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ [set-env.js] Advertencia: No se encontraron SUPABASE_URL o SUPABASE_ANON_KEY en .env ni en el entorno.');
}

const envDir = path.resolve(__dirname, '../src/environments');
if (!fs.existsSync(envDir)) {
  fs.mkdirSync(envDir, { recursive: true });
}

const envProdContent = `export const environment = {
  production: true,
  supabase: {
    url: '${supabaseUrl}',
    anonKey: '${supabaseAnonKey}',
  },
};
`;

const envDevContent = `export const environment = {
  production: false,
  supabase: {
    url: '${supabaseUrl}',
    anonKey: '${supabaseAnonKey}',
  },
};
`;

fs.writeFileSync(path.join(envDir, 'environment.ts'), envProdContent, 'utf8');
fs.writeFileSync(path.join(envDir, 'environment.development.ts'), envDevContent, 'utf8');

console.log('✅ [set-env.js] Archivos de entorno generados exitosamente en src/environments/');
