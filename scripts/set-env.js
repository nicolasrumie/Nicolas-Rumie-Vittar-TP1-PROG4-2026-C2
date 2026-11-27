const fs = require('fs');
const path = require('path');

// Credenciales públicas de Supabase (Anon Key protegida por RLS en PostgreSQL)
const DEFAULT_SUPABASE_URL = 'https://iiaolgabbqhpnqoiaino.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpYW9sZ2FiYnFocG5xb2lhaW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwMDA4NTQsImV4cCI6MjEwNTU3Njg1NH0.nrQ5ig-2lg0a3PPpLOOx8K2WsbAPwdT5--9M7UmB1Xg';

// Cargar variables desde el entorno o archivo .env si existe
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

// Resguardo de producción para entornos de deploy (Vercel, Netlify, Render, etc.)
if (!supabaseUrl) {
  console.log('ℹ️ [set-env.js] SUPABASE_URL no detectada en process.env ni .env. Aplicando fallback de producción.');
  supabaseUrl = DEFAULT_SUPABASE_URL;
}

if (!supabaseAnonKey) {
  console.log('ℹ️ [set-env.js] SUPABASE_ANON_KEY no detectada en process.env ni .env. Aplicando fallback de producción.');
  supabaseAnonKey = DEFAULT_SUPABASE_ANON_KEY;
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

console.log('✅ [set-env.js] Archivos de entorno generados exitosamente en src/environments/ con credenciales válidas.');
