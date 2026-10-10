const fs = require('fs');
const path = require('path');

// Cargar variables desde .env si existe (entorno local)
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  envConfig.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...values] = trimmed.split('=');
      if (key && values.length > 0) {
        process.env[key.trim()] = values.join('=').trim();
      }
    }
  });
}

const supabaseUrl = process.env.SUPABASE_URL || 'https://iiaolgabbqhpnqoiaino.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpYW9sZ2FiYnFocG5xb2lhaW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwMDA4NTQsImV4cCI6MjEwNTU3Njg1NH0.nrQ5ig-2lg0a3PPpLOOx8K2WsbAPwdT5--9M7UmB1Xg';

const envDirectory = path.join(__dirname, '../src/environments');

if (!fs.existsSync(envDirectory)) {
  fs.mkdirSync(envDirectory, { recursive: true });
}

const prodEnvContent = `export const environment = {
  production: true,
  supabase: {
    url: '${supabaseUrl}',
    anonKey: '${supabaseAnonKey}',
  },
};
`;

const devEnvContent = `export const environment = {
  production: false,
  supabase: {
    url: '${supabaseUrl}',
    anonKey: '${supabaseAnonKey}',
  },
};
`;

fs.writeFileSync(path.join(envDirectory, 'environment.ts'), prodEnvContent, 'utf8');
fs.writeFileSync(path.join(envDirectory, 'environment.development.ts'), devEnvContent, 'utf8');

console.log('✅ Archivos de entorno generados en src/environments/');
