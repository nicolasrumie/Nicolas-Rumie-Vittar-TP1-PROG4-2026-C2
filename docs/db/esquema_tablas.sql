-- ============================================================================
-- SCRIPT DE ESTRUCTURA Y TABLAS DDL (esquema_tablas.sql) - Lumina Cine
-- ============================================================================
--
-- Propósito:
-- Definir las sentencias DDL (Data Definition Language) puras para la creación
-- del esquema de base de datos en Supabase / PostgreSQL según la arquitectura MVC.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABLA: perfiles (Estructura real en Supabase)
CREATE TABLE IF NOT EXISTS public.perfiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    rol TEXT NOT NULL DEFAULT 'cliente', -- 'cliente', 'empleado', 'admin'
    puntos INTEGER NOT NULL DEFAULT 0,
    saldo_credito NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. TABLA: peliculas
CREATE TABLE IF NOT EXISTS public.peliculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    sinopsis TEXT NOT NULL,
    duracion_minutos INTEGER NOT NULL,
    url_portada TEXT NOT NULL,
    generos TEXT[] NOT NULL DEFAULT '{}',
    clasificacion_edad TEXT NOT NULL DEFAULT 'ATP',
    formatos TEXT[] NOT NULL DEFAULT '{"2D"}',
    idiomas TEXT[] NOT NULL DEFAULT '{"subtitulada"}',
    es_preventa BOOLEAN NOT NULL DEFAULT false,
    precio_preventa NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. TABLA: productos_candy
CREATE TABLE IF NOT EXISTS public.productos_candy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    descripcion TEXT,
    precio NUMERIC(10, 2) NOT NULL,
    categoria TEXT NOT NULL DEFAULT 'combos', -- 'combos', 'pochoclos', 'bebidas', 'golosinas'
    url_imagen TEXT,
    disponible BOOLEAN NOT NULL DEFAULT true,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. TABLA: salas
CREATE TABLE IF NOT EXISTS public.salas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    capacidad INTEGER NOT NULL DEFAULT 100,
    formatos_soportados TEXT[] NOT NULL DEFAULT '{"2D"}',
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. TABLA: funciones
CREATE TABLE IF NOT EXISTS public.funciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelicula_id UUID REFERENCES public.peliculas(id) ON DELETE CASCADE,
    sala_id UUID REFERENCES public.salas(id) ON DELETE CASCADE,
    fecha_hora TIMESTAMP WITH TIME ZONE NOT NULL,
    formato TEXT NOT NULL DEFAULT '2D',
    idioma TEXT NOT NULL DEFAULT 'subtitulada',
    precio_base NUMERIC(10, 2) NOT NULL DEFAULT 4500.00,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 6. TABLA: cupones
CREATE TABLE IF NOT EXISTS public.cupones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo TEXT UNIQUE NOT NULL,
    porcentaje_descuento NUMERIC(5, 2) NOT NULL,
    puntos_requeridos INTEGER NOT NULL DEFAULT 0,
    monto_minimo NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    limite_usos INTEGER NOT NULL DEFAULT 100,
    usos_actuales INTEGER NOT NULL DEFAULT 0,
    activo BOOLEAN NOT NULL DEFAULT true,
    fecha_expiracion TIMESTAMP WITH TIME ZONE,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 7. TABLA: compras
CREATE TABLE IF NOT EXISTS public.compras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    perfil_id UUID REFERENCES public.perfiles(id) ON DELETE SET NULL,
    monto_total NUMERIC(10, 2) NOT NULL,
    puntos_obtenidos INTEGER NOT NULL DEFAULT 0,
    metodo_pago TEXT NOT NULL DEFAULT 'tarjeta',
    estado TEXT NOT NULL DEFAULT 'completada',
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 8. TABLA: historial_puntos (RN-08 Registro del Programa de Fidelidad y Canjes)
CREATE TABLE IF NOT EXISTS public.historial_puntos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    perfil_id UUID REFERENCES public.perfiles(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('acreditacion', 'canje')),
    puntos INTEGER NOT NULL,
    concepto TEXT NOT NULL,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);
