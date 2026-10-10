import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  /**
   * Instancia única encapsulada del cliente de Supabase.
   */
  private readonly client: SupabaseClient;

  constructor() {
    this.client = createClient(
      environment.supabase.url,
      environment.supabase.anonKey,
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
