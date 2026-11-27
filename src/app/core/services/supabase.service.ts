import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

const DEFAULT_SUPABASE_URL = 'https://iiaolgabbqhpnqoiaino.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpYW9sZ2FiYnFocG5xb2lhaW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwMDA4NTQsImV4cCI6MjEwNTU3Njg1NH0.nrQ5ig-2lg0a3PPpLOOx8K2WsbAPwdT5--9M7UmB1Xg';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  /**
   * Instancia única encapsulada del cliente de Supabase.
   */
  private readonly client: SupabaseClient;

  constructor() {
    const url = environment?.supabase?.url || DEFAULT_SUPABASE_URL;
    const anonKey = environment?.supabase?.anonKey || DEFAULT_SUPABASE_ANON_KEY;

    this.client = createClient(
      url,
      anonKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }
    );
  }

  /**
   * Getter público para exponer el cliente de Supabase a otros servicios de la capa de dominio.
   */
  get clientInstance(): SupabaseClient {
    return this.client;
  }
}
