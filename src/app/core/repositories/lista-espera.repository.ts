/**
 * ============================================================================
 * Repositorio de Lista de Espera para Funciones Agotadas (RF-20 / RN-20)
 * ============================================================================
 *
 * Implementa la gestión de cola FIFO ante aforo al 100%, despacho automático
 * de turnos exclusivos de 15 minutos ante cancelación de entradas, rotación
 * automática al siguiente en la fila si expira el tiempo, y telemetría admin.
 *
 * Persistencia Dual:
 * Conecta con Supabase ('lista_espera_funciones') con respaldo sincronizado
 * en LocalStorage ('lumina_lista_espera_db') para resiliencia continua.
 */

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { NotificacionService } from '../services/notificacion.service';
import { FuncionRepository, FuncionItem } from './funcion.repository';
import {
  CrearInscripcionEsperaDto,
  EstadoEsperaFuncionUsuario,
  EstadoListaEspera,
  InscripcionListaEspera,
} from '../models/lista-espera.model';

const STORAGE_KEY = 'lumina_lista_espera_db';
export const VENTANA_EXCLUSIVA_MINUTOS = 15;
export const VENTANA_EXCLUSIVA_MS = VENTANA_EXCLUSIVA_MINUTOS * 60 * 1000;

function esUuidValido(val?: string | null): boolean {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
}

@Injectable({
  providedIn: 'root',
})
export class ListaEsperaRepository {
  private readonly supabaseService = inject(SupabaseService);
  private readonly notificacionService = inject(NotificacionService);
  private readonly funcionRepository = inject(FuncionRepository);

  private evaluandoExpiraciones = false;

  // =========================================================================
  // PERSISTENCIA LOCAL DE RESPALDO Y FUSIÓN CON SUPABASE
  // =========================================================================

  private leerLocal(): InscripcionListaEspera[] {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private guardarLocal(lista: InscripcionListaEspera[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    } catch (e) {
      console.warn('ListaEsperaRepository: No se pudo persistir en LocalStorage:', e);
    }
  }

  /**
   * Recupera todas las inscripciones combinando Supabase PostgreSQL + respaldo local,
   * preservando metadatos enriquecidos y recalculando puestos activos FIFO.
   */
  private async obtenerTodasCombinadas(funcionIdFiltro?: string): Promise<InscripcionListaEspera[]> {
    const locales = this.leerLocal();
    const mapaLocal = new Map<string, InscripcionListaEspera>(locales.map((item) => [item.id, item]));

    let remotas: InscripcionListaEspera[] = [];
    try {
      let query = this.supabaseService.clientInstance
        .from('lista_espera_funciones')
        .select(`
          *,
          funciones (
            id,
            fecha_hora,
            formato,
            peliculas (titulo),
            salas (nombre)
          )
        `)
        .order('posicion', { ascending: true });

      if (funcionIdFiltro && esUuidValido(funcionIdFiltro)) {
        query = query.eq('funcion_id', funcionIdFiltro);
      }

      const { data, error } = await query;

      if (!error && Array.isArray(data)) {
        remotas = data.map((row: any) => {
          const previoLocal = mapaLocal.get(row.id);
          const fnRel = row.funciones;
          const peliRel = Array.isArray(fnRel?.peliculas) ? fnRel.peliculas[0] : fnRel?.peliculas;
          const salaRel = Array.isArray(fnRel?.salas) ? fnRel.salas[0] : fnRel?.salas;

          return {
            id: row.id,
            funcionId: row.funcion_id,
            usuarioId: row.usuario_id,
            usuarioNombre: previoLocal?.usuarioNombre,
            usuarioEmail: previoLocal?.usuarioEmail,
            peliculaTitulo: peliRel?.titulo || previoLocal?.peliculaTitulo,
            salaNombre: salaRel?.nombre || previoLocal?.salaNombre,
            fechaHoraFuncion: fnRel?.fecha_hora || previoLocal?.fechaHoraFuncion,
            formatoFuncion: fnRel?.formato || previoLocal?.formatoFuncion,
            posicion: Number(row.posicion || 1),
            puestoActual: Number(row.posicion || 1),
            estado: (row.estado as EstadoListaEspera) || 'en_espera',
            notificadoEn: row.notificado_en || null,
            expiraEn: row.expira_en || null,
            creadoEn: row.creado_en || previoLocal?.creadoEn || new Date().toISOString(),
            butacasRetenidas: previoLocal?.butacasRetenidas,
          };
        });
      }
    } catch (e) {
      console.warn('ListaEsperaRepository: Usando almacén local por contingencia en tabla remota:', e);
    }

    // Fusionar remotas y locales sin perder registros creados solo localmente
    const fusion = new Map<string, InscripcionListaEspera>();
    for (const loc of locales) {
      if (!funcionIdFiltro || loc.funcionId === funcionIdFiltro) {
        fusion.set(loc.id, loc);
      }
    }
    for (const rem of remotas) {
      fusion.set(rem.id, rem);
    }

    const resultado = Array.from(fusion.values()).sort((a, b) => {
      if (a.funcionId !== b.funcionId) return a.funcionId.localeCompare(b.funcionId);
      if (a.posicion !== b.posicion) return a.posicion - b.posicion;
      return new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime();
    });

    this.recalcularPuestosActivos(resultado);

    // Sincronizar copia local consolidada si trajimos todo sin filtro
    if (!funcionIdFiltro && remotas.length > 0) {
      const todosConsolidados = new Map<string, InscripcionListaEspera>(locales.map((l) => [l.id, l]));
      for (const r of resultado) {
        todosConsolidados.set(r.id, r);
      }
      this.guardarLocal(Array.from(todosConsolidados.values()));
    }

    return resultado;
  }

  /**
   * Calcula el puesto efectivo actual (1, 2, 3...) dentro de los usuarios activos por función.
   */
  private recalcularPuestosActivos(lista: InscripcionListaEspera[]): void {
    const porFuncion = new Map<string, InscripcionListaEspera[]>();
    for (const item of lista) {
      const arr = porFuncion.get(item.funcionId) || [];
      arr.push(item);
      porFuncion.set(item.funcionId, arr);
    }

    for (const grupo of porFuncion.values()) {
      grupo.sort((a, b) => a.posicion - b.posicion);
      let contadorActivos = 0;
      for (const insc of grupo) {
        if (insc.estado === 'notificado' || insc.estado === 'en_espera') {
          contadorActivos++;
          insc.puestoActual = contadorActivos;
        } else {
          insc.puestoActual = insc.posicion;
        }
      }
    }
  }

  // =========================================================================
  // RN-20.4: EVALUACIÓN AUTOMÁTICA DE EXPIRACIÓN DE 15 MIN Y ROTACIÓN FIFO
  // =========================================================================

  /**
   * Verifica si existen turnos en estado 'notificado' cuyo límite de 15 minutos haya caducado.
   * En caso afirmativo, los pasa a 'expirado' y asigna automáticamente el turno al siguiente en la fila.
   */
  async evaluarExpiracionesYRotar(funcionIdFiltro?: string): Promise<void> {
    if (this.evaluandoExpiraciones) return;
    this.evaluandoExpiraciones = true;

    try {
      // 1. Invocar el procedimiento atómico en el servidor PostgreSQL (R3.3)
      try {
        const { data: rpcRes, error: rpcErr } = await this.supabaseService.clientInstance
          .rpc('rotar_lista_espera_servidor', {
            p_funcion_id: funcionIdFiltro || null,
          });
        if (!rpcErr && rpcRes?.resultado === 'exito') {
          console.log('ListaEsperaRepository: Rotación atómica ejecutada en servidor PostgreSQL:', rpcRes);
        }
      } catch (errRpc) {
        console.warn('ListaEsperaRepository: Error invocando rotar_lista_espera_servidor en DB:', errRpc);
      }

      const lista = await this.obtenerTodasCombinadas(funcionIdFiltro);
      const ahoraMs = Date.now();
      const expirados = lista.filter(
        (item) =>
          item.estado === 'notificado' &&
          item.expiraEn &&
          new Date(item.expiraEn).getTime() <= ahoraMs
      );

      if (expirados.length === 0) return;

      const locales = this.leerLocal();

      for (const vencido of expirados) {
        // 1. Marcar como expirado en Supabase DB
        if (esUuidValido(vencido.id)) {
          try {
            await this.supabaseService.clientInstance
              .from('lista_espera_funciones')
              .update({ estado: 'expirado' })
              .eq('id', vencido.id);
          } catch {}
        }

        // 2. Actualizar en respaldo local
        const idxLocal = locales.findIndex((l) => l.id === vencido.id);
        if (idxLocal >= 0) {
          locales[idxLocal] = { ...locales[idxLocal], estado: 'expirado' };
        } else {
          locales.push({ ...vencido, estado: 'expirado' });
        }
        this.guardarLocal(locales);

        // 3. RN-20.4: Pasar automáticamente el turno exclusivo de 15 min al siguiente usuario en 'en_espera'
        await this.despacharSiguienteInterno(vencido.funcionId, {
          peliculaTitulo: vencido.peliculaTitulo,
          salaNombre: vencido.salaNombre,
          horario: vencido.fechaHoraFuncion,
          butacasLiberadas: vencido.butacasRetenidas,
        });
      }
    } finally {
      this.evaluandoExpiraciones = false;
    }
  }

  // =========================================================================
  // INSCRIPCIÓN EN COLA FIFO (RN-20.1 / RN-20.2)
  // =========================================================================

  async inscribirse(dto: CrearInscripcionEsperaDto): Promise<{
    exito: boolean;
    mensaje: string;
    inscripcion?: InscripcionListaEspera;
  }> {
    if (!dto.funcionId || !dto.usuarioId) {
      return { exito: false, mensaje: 'Debés iniciar sesión con tu cuenta de cliente para anotarte en la lista de espera.' };
    }

    await this.evaluarExpiracionesYRotar(dto.funcionId);

    const existentesFuncion = await this.obtenerTodasCombinadas(dto.funcionId);

    // RN-20.2: Validar única suscripción activa por usuario y función
    const yaInscripto = existentesFuncion.find(
      (i) =>
        i.usuarioId === dto.usuarioId &&
        (i.estado === 'en_espera' || i.estado === 'notificado')
    );

    if (yaInscripto) {
      return {
        exito: false,
        mensaje:
          yaInscripto.estado === 'notificado'
            ? '¡Ya tenés un turno exclusivo activo para comprar tu entrada en esta función!'
            : `Ya te encontrás anotado en la lista de espera de esta función (Puesto N.º ${yaInscripto.puestoActual}).`,
        inscripcion: yaInscripto,
      };
    }

    // Calcular posición secuencial cronológica FIFO (1, 2, 3...)
    const maxPosicion = existentesFuncion.reduce((max, item) => Math.max(max, item.posicion || 0), 0);
    const activosCount = existentesFuncion.filter(
      (i) => i.estado === 'en_espera' || i.estado === 'notificado'
    ).length;

    const nuevaPosicion = Math.max(maxPosicion + 1, activosCount + 1);
    const puestoActual = activosCount + 1;
    const ahoraIso = new Date().toISOString();
    let idGenerado = crypto.randomUUID ? crypto.randomUUID() : `esp-${Date.now()}`;

    // Intentar persistir en Supabase PostgreSQL
    if (esUuidValido(dto.funcionId) && esUuidValido(dto.usuarioId)) {
      try {
        const { data, error } = await this.supabaseService.clientInstance
          .from('lista_espera_funciones')
          .insert([
            {
              funcion_id: dto.funcionId,
              usuario_id: dto.usuarioId,
              posicion: nuevaPosicion,
              estado: 'en_espera',
            },
          ])
          .select()
          .maybeSingle();

        if (!error && data?.id) {
          idGenerado = data.id;
        }
      } catch (e) {
        console.warn('ListaEsperaRepository: Guardando inscripción en respaldo local:', e);
      }
    }

    const nuevaInscripcion: InscripcionListaEspera = {
      id: idGenerado,
      funcionId: dto.funcionId,
      usuarioId: dto.usuarioId,
      usuarioNombre: dto.usuarioNombre,
      usuarioEmail: dto.usuarioEmail,
      peliculaTitulo: dto.peliculaTitulo,
      salaNombre: dto.salaNombre,
      fechaHoraFuncion: dto.fechaHoraFuncion,
      formatoFuncion: dto.formatoFuncion,
      posicion: nuevaPosicion,
      puestoActual,
      estado: 'en_espera',
      notificadoEn: null,
      expiraEn: null,
      creadoEn: ahoraIso,
    };

    const locales = this.leerLocal();
    locales.push(nuevaInscripcion);
    this.recalcularPuestosActivos(locales);
    this.guardarLocal(locales);

    return {
      exito: true,
      mensaje: `¡Te anotaste exitosamente en la Lista de Espera! Tu posición actual en la fila es la N.º ${puestoActual}.`,
      inscripcion: nuevaInscripcion,
    };
  }

  // =========================================================================
  // DESPACHO DE TURNO EXCLUSIVO DE 15 MINUTOS (RN-20.3 / RN-20.4)
  // =========================================================================

  /**
   * Al cancelarse una entrada para `funcionId`, busca al primer cliente en espera (FIFO),
   * retiene el cupo durante 15 minutos exclusivos y le envía notificación inmediata.
   */
  async despacharSiguienteEnFila(
    funcionId: string,
    meta?: {
      peliculaTitulo?: string;
      salaNombre?: string;
      horario?: string;
      butacasLiberadas?: string[];
    }
  ): Promise<InscripcionListaEspera | null> {
    if (!funcionId) return null;
    await this.evaluarExpiracionesYRotar(funcionId);
    return this.despacharSiguienteInterno(funcionId, meta);
  }

  private async despacharSiguienteInterno(
    funcionId: string,
    meta?: {
      peliculaTitulo?: string;
      salaNombre?: string;
      horario?: string;
      butacasLiberadas?: string[];
    }
  ): Promise<InscripcionListaEspera | null> {
    const listaFuncion = await this.obtenerTodasCombinadas(funcionId);
    const siguiente = listaFuncion
      .filter((item) => item.estado === 'en_espera')
      .sort((a, b) => a.posicion - b.posicion)[0];

    if (!siguiente) {
      return null;
    }

    const ahora = new Date();
    const expira = new Date(ahora.getTime() + VENTANA_EXCLUSIVA_MS);
    const notificadoEnIso = ahora.toISOString();
    const expiraEnIso = expira.toISOString();

    // Resolver datos descriptivos de la función si no vinieron en meta
    let tituloPeli = meta?.peliculaTitulo || siguiente.peliculaTitulo || 'Función de Cine';
    let salaNombre = meta?.salaNombre || siguiente.salaNombre || 'Sala Lúmina';
    let horario = meta?.horario || siguiente.fechaHoraFuncion || '';

    if (tituloPeli === 'Función de Cine' || !horario) {
      try {
        const funciones = await this.funcionRepository.obtenerFunciones();
        const fn = funciones.find((f) => f.id === funcionId);
        if (fn) {
          tituloPeli = fn.peliculaTitulo || tituloPeli;
          salaNombre = fn.salaNombre || salaNombre;
          horario = fn.fechaHora || horario;
        }
      } catch {}
    }

    // 1. Actualizar en Supabase PostgreSQL
    if (esUuidValido(siguiente.id)) {
      try {
        await this.supabaseService.clientInstance
          .from('lista_espera_funciones')
          .update({
            estado: 'notificado',
            notificado_en: notificadoEnIso,
            expira_en: expiraEnIso,
          })
          .eq('id', siguiente.id);
      } catch (e) {
        console.warn('ListaEsperaRepository: Error al actualizar estado notificado en DB remota:', e);
      }
    }

    // 2. Actualizar en respaldo local
    const actualizado: InscripcionListaEspera = {
      ...siguiente,
      peliculaTitulo: tituloPeli,
      salaNombre,
      fechaHoraFuncion: horario || siguiente.fechaHoraFuncion,
      estado: 'notificado',
      notificadoEn: notificadoEnIso,
      expiraEn: expiraEnIso,
      butacasRetenidas: meta?.butacasLiberadas || siguiente.butacasRetenidas,
    };

    const locales = this.leerLocal();
    const idx = locales.findIndex((l) => l.id === siguiente.id);
    if (idx >= 0) {
      locales[idx] = actualizado;
    } else {
      locales.push(actualizado);
    }
    this.recalcularPuestosActivos(locales);
    this.guardarLocal(locales);

    // 3. RN-20.3: Despachar Notificación Push y al Centro de Notificaciones (RF-12 / RNF-09)
    try {
      await this.notificacionService.crearNotificacion({
        usuarioId: siguiente.usuarioId,
        tipo: 'espera_turno',
        titulo: `🎟️ ¡Turno habilitado por 15 min: ${tituloPeli}!`,
        mensaje: `Se liberó una butaca en ${salaNombre}. Por ser el primero en la lista de espera, tenés 15 minutos de reserva exclusiva para comprar tu entrada.`,
        enlace: `/comprar/${funcionId}`,
        datosAdicionales: {
          funcionId,
          peliculaTitulo: tituloPeli,
          salaNombre,
          horario,
          butacas: meta?.butacasLiberadas,
        },
      });
    } catch (eNotif) {
      console.warn('ListaEsperaRepository: Error enviando notificación de turno:', eNotif);
    }

    return actualizado;
  }

  // =========================================================================
  // TRANSICIÓN A 'COMPRADO' Y BAJA VOLUNTARIA DE LA FILA
  // =========================================================================

  /**
   * Marca como 'comprado' el turno o inscripción activa del usuario tras confirmar su compra.
   */
  async marcarComoComprado(funcionId: string, usuarioId: string): Promise<void> {
    if (!funcionId || !usuarioId) return;

    const lista = await this.obtenerTodasCombinadas(funcionId);
    const activa = lista.find(
      (i) =>
        i.usuarioId === usuarioId &&
        (i.estado === 'notificado' || i.estado === 'en_espera')
    );

    if (!activa) return;

    if (esUuidValido(activa.id)) {
      try {
        await this.supabaseService.clientInstance
          .from('lista_espera_funciones')
          .update({ estado: 'comprado' })
          .eq('id', activa.id);
      } catch {}
    }

    const locales = this.leerLocal();
    const idx = locales.findIndex((l) => l.id === activa.id);
    if (idx >= 0) {
      locales[idx] = { ...locales[idx], estado: 'comprado', butacasRetenidas: [] };
    } else {
      locales.push({ ...activa, estado: 'comprado', butacasRetenidas: [] });
    }
    this.recalcularPuestosActivos(locales);
    this.guardarLocal(locales);
  }

  /**
   * Permite al cliente darse de baja de una lista de espera desde su perfil.
   * Si tenía el turno activo ('notificado'), cede inmediatamente el turno al siguiente en la cola.
   */
  async cancelarInscripcion(
    inscripcionId: string,
    usuarioId: string
  ): Promise<{ exito: boolean; mensaje: string }> {
    const todas = await this.obtenerTodasCombinadas();
    const target = todas.find((i) => i.id === inscripcionId && i.usuarioId === usuarioId);
    if (!target) {
      return { exito: false, mensaje: 'No se encontró la inscripción solicitada.' };
    }

    const estabaNotificado = target.estado === 'notificado';

    if (esUuidValido(inscripcionId)) {
      try {
        await this.supabaseService.clientInstance
          .from('lista_espera_funciones')
          .delete()
          .eq('id', inscripcionId);
      } catch {}
    }

    const locales = this.leerLocal().filter((l) => l.id !== inscripcionId);
    this.recalcularPuestosActivos(locales);
    this.guardarLocal(locales);

    if (estabaNotificado) {
      await this.despacharSiguienteInterno(target.funcionId, {
        peliculaTitulo: target.peliculaTitulo,
        salaNombre: target.salaNombre,
        horario: target.fechaHoraFuncion,
        butacasLiberadas: target.butacasRetenidas,
      });
    }

    return {
      exito: true,
      mensaje: 'Te diste de baja de la lista de espera correctamente.',
    };
  }

  // =========================================================================
  // CONSULTAS PARA COMPRAR, PERFIL (RN-20.5) Y ADMIN (RN-20.6)
  // =========================================================================

  /**
   * Obtiene el estado integral de la cola de espera de una función para la vista de selección de butacas.
   */
  async obtenerEstadoFuncion(
    funcionId: string,
    usuarioId?: string | null
  ): Promise<EstadoEsperaFuncionUsuario> {
    if (!funcionId) {
      return {
        miInscripcion: null,
        turnosNotificadosActivos: [],
        totalEnEspera: 0,
        butacasRetenidasOtrosUsuarios: [],
      };
    }

    await this.evaluarExpiracionesYRotar(funcionId);
    const lista = await this.obtenerTodasCombinadas(funcionId);
    const ahoraMs = Date.now();

    const turnosNotificadosActivos = lista.filter(
      (i) =>
        i.estado === 'notificado' &&
        (!i.expiraEn || new Date(i.expiraEn).getTime() > ahoraMs)
    );

    const miInscripcion = usuarioId
      ? lista.find(
          (i) =>
            i.usuarioId === usuarioId &&
            (i.estado === 'notificado' || i.estado === 'en_espera')
        ) || null
      : null;

    const totalEnEspera = lista.filter(
      (i) => i.estado === 'en_espera' || i.estado === 'notificado'
    ).length;

    const butacasRetenidasOtrosUsuarios: string[] = [];
    for (const turno of turnosNotificadosActivos) {
      if (turno.usuarioId !== usuarioId && Array.isArray(turno.butacasRetenidas)) {
        for (const cod of turno.butacasRetenidas) {
          if (cod) butacasRetenidasOtrosUsuarios.push(cod);
        }
      }
    }

    return {
      miInscripcion,
      turnosNotificadosActivos,
      totalEnEspera,
      butacasRetenidasOtrosUsuarios,
    };
  }

  /**
   * RN-20.5: Obtiene todas las suscripciones del usuario para la pestaña "Mis Listas de Espera" en Perfil
   * y para alertas de turno activo en Cartelera.
   */
  async obtenerPorUsuario(usuarioId: string): Promise<InscripcionListaEspera[]> {
    if (!usuarioId) return [];

    await this.evaluarExpiracionesYRotar();
    const todas = await this.obtenerTodasCombinadas();
    const propias = todas.filter((i) => i.usuarioId === usuarioId);

    if (propias.length === 0) return [];

    // Completar datos de película y sala si algún registro provino sin join
    let mapaFunciones = new Map<string, FuncionItem>();
    const faltaMetadata = propias.some((p) => !p.peliculaTitulo || !p.fechaHoraFuncion);
    if (faltaMetadata) {
      try {
        const funciones = await this.funcionRepository.obtenerFunciones();
        mapaFunciones = new Map(funciones.map((f) => [f.id, f]));
      } catch {}
    }

    const enriquecidas = propias.map((item) => {
      const fn = mapaFunciones.get(item.funcionId);
      return {
        ...item,
        peliculaTitulo: item.peliculaTitulo || fn?.peliculaTitulo || 'Función Cinematográfica',
        salaNombre: item.salaNombre || fn?.salaNombre || 'Sala Lúmina',
        fechaHoraFuncion: item.fechaHoraFuncion || fn?.fechaHora || '',
        formatoFuncion: item.formatoFuncion || fn?.formato || '2D',
      };
    });

    const prioridadEstado: Record<EstadoListaEspera, number> = {
      notificado: 1,
      en_espera: 2,
      comprado: 3,
      expirado: 4,
    };

    return enriquecidas.sort((a, b) => {
      const pA = prioridadEstado[a.estado] || 9;
      const pB = prioridadEstado[b.estado] || 9;
      if (pA !== pB) return pA - pB;
      return new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime();
    });
  }

  /**
   * RN-20.6: Retorna el mapa { [funcionId]: cantidadActivaEnEspera } para el Panel Admin.
   */
  async obtenerConteoPorFunciones(): Promise<Record<string, number>> {
    await this.evaluarExpiracionesYRotar();
    const todas = await this.obtenerTodasCombinadas();
    const conteo: Record<string, number> = {};

    for (const item of todas) {
      if (item.estado === 'en_espera' || item.estado === 'notificado') {
        conteo[item.funcionId] = (conteo[item.funcionId] || 0) + 1;
      }
    }

    return conteo;
  }
}
