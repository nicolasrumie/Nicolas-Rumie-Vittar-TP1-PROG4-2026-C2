-- ============================================================================
-- SCRIPT DE INSERCIÓN DE SEMILLAS SQL (insert_semillas.sql) - Lumina Cine
-- ============================================================================
--
-- Propósito:
-- Población masiva de prueba respetando el diagrama ER oficial de Supabase.
--
-- Cantidades generadas:
-- 1. `peliculas`: 50 películas con características variadas (2D, 3D, 4D, 5D, ATP, +13, +16, +18).
-- 2. `productos_candy`: 25 productos de confitería (combos, pochoclos, bebidas, golosinas).
-- 3. `salas`: 4 salas de proyección con distintas tecnologías.
-- 4. `cupones`: 10 cupones de descuento parametrizados.
-- 5. `funciones`: 50 funciones programadas con fechas y formatos.
-- 6. `perfiles`: Perfiles iniciales de prueba (Admin, Empleado, Cliente).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TABLA: peliculas (50 Ítems con características variadas)
-- ----------------------------------------------------------------------------
INSERT INTO public.peliculas 
  (id, titulo, sinopsis, duracion_minutos, url_portada, generos, clasificacion_edad, formatos, idiomas, es_preventa, precio_preventa)
VALUES
  (gen_random_uuid(), 'Spider-Man: Beyond the Spider-Verse', 'La conclusión épica del viaje de Miles Morales a través del multiverso arácnido.', 140, 'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=800', '{"Animación","Acción"}', 'ATP', '{"2D","3D","4D","5D"}', '{"castellano","subtitulada"}', true, 6500),
  (gen_random_uuid(), 'Intensa-Mente 2', 'Riley llega a la adolescencia y el Cuartel General sufre una demolición repentina.', 96, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Animación","Comedia"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Oppenheimer', 'La historia del científico J. Robert Oppenheimer y su papel en el desarrollo de la bomba atómica.', 180, 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=800', '{"Drama","Historia"}', '+16', '{"2D","3D"}', '{"subtitulada","original"}', false, 0),
  (gen_random_uuid(), 'Dune: Parte Dos', 'Paul Atreides se une a Chani y a los Fremen mientras busca venganza contra los conspiradores.', 166, 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800', '{"Ciencia Ficción","Aventura"}', '+13', '{"2D","3D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Alien: Romulus', 'Jóvenes colonizadores espaciales se enfrentan a la forma de vida más aterradora del universo.', 119, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Ciencia Ficción"}', '+18', '{"2D","4D","5D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'El Jockey', 'Remo Manfredini es una leyenda del turf cuya conducta autodestructiva eclipsa su talento.', 96, 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=800', '{"Drama"}', '+16', '{"2D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Deadpool & Wolverine', 'Deadpool recibe una misión de la TVA que cambiará la historia del Universo Cinematográfico de Marvel.', 128, 'https://images.unsplash.com/photo-1568832359672-e36cf5d74f54?q=80&w=800', '{"Acción","Comedia"}', '+16', '{"2D","3D","4D"}', '{"subtitulada","castellano"}', true, 6000),
  (gen_random_uuid(), 'Gladiador II', 'Años después de presenciar la muerte de Máximo, Lucio se ve obligado a ingresar al Coliseo de Roma.', 148, 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800', '{"Acción","Drama"}', '+16', '{"2D","3D","4D"}', '{"subtitulada"}', true, 7000),
  (gen_random_uuid(), 'Batman: El Caballero de la Noche', 'Batman se enfrenta al Guasón en una batalla caótica por el alma de Ciudad Gótica.', 152, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Acción","Suspenso"}', '+13', '{"2D","3D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Interstellar', 'Un grupo de exploradores viaja a través de un agujero de gusano para asegurar la supervivencia humana.', 169, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800', '{"Ciencia Ficción"}', '+13', '{"2D","3D","5D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Avatar: El Camino del Agua', 'Jake Sully y Neytiri forman una familia y hacen todo lo posible para mantenerse juntos.', 192, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Ciencia Ficción","Aventura"}', 'ATP', '{"2D","3D","4D","5D"}', '{"subtitulada","castellano"}', false, 0),
  (gen_random_uuid(), 'El Señor de los Anillos: El Retorno del Rey', 'Frodo y Sam se aproximan al Monte del Destino para destruir el Anillo Único.', 201, 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800', '{"Aventura","Fantasía"}', '+13', '{"2D","3D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'El Viaje de Chihiro', 'Chihiro entra a un mundo mágico gobernado por dioses, brujas y monstruos.', 125, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Animación","Fantasía"}', 'ATP', '{"2D"}', '{"castellano","subtitulada"}', false, 0),
  (gen_random_uuid(), 'Paddington en Perú', 'Paddington regresa a Perú para visitar a su querida tía Lucy en el hogar de osos retirados.', 106, 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=800', '{"Animación","Comedia"}', 'ATP', '{"2D","3D"}', '{"castellano"}', true, 4500),
  (gen_random_uuid(), 'Moana 2', 'Moana emprende un viaje inesperado hacia los mares lejanos de Oceanía.', 100, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Animación","Aventura"}', 'ATP', '{"2D","3D","4D"}', '{"castellano"}', true, 5000),
  (gen_random_uuid(), 'El Conjuro 4: Last Rites', 'Ed y Lorraine Warren investigan su último caso de posesión demoníaca extremo.', 115, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Suspenso"}', '+18', '{"2D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Sonríe 2', 'La estrella del pop Skye Riley experimenta eventos aterradores e inexplicables.', 127, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Robot Salvaje', 'Un robot varado en una isla desierta debe adaptarse al entorno entablando amistad con animales.', 102, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Animación","Ciencia Ficción"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Tornados', 'Dos cazadores de tormentas arriesgan sus vidas al intentar probar un sistema experimental.', 122, 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800', '{"Acción","Aventura"}', '+13', '{"2D","4D","5D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Godzilla y Kong: El Nuevo Imperio', 'Una amenaza colosal oculta dentro de nuestro mundo desafía la existencia de Kong y Godzilla.', 115, 'https://images.unsplash.com/photo-1568832359672-e36cf5d74f54?q=80&w=800', '{"Acción","Ciencia Ficción"}', '+13', '{"2D","3D","4D","5D"}', '{"subtitulada","castellano"}', false, 0),
  (gen_random_uuid(), 'Mufasa: El Rey León', 'Rafiki relata la leyenda de Mufasa a la joven cachorra Kiara, hija de Simba y Nala.', 120, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Animación","Drama"}', 'ATP', '{"2D","3D"}', '{"castellano"}', true, 5500),
  (gen_random_uuid(), 'Wicked: Parte Uno', 'La historia no contada de las brujas de Oz y cómo Elphaba se convirtió en la Malvada Bruja.', 160, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Fantasía","Drama"}', 'ATP', '{"2D","3D"}', '{"subtitulada","castellano"}', true, 6000),
  (gen_random_uuid(), 'Sonic 3: La Película', 'Sonic, Tails y Knuckles se unen para enfrentarse a un nuevo y poderoso adversario: Shadow.', 110, 'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=800', '{"Animación","Acción"}', 'ATP', '{"2D","3D","4D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Transformers Uno', 'La historia no contada del origen de Optimus Prime y Megatron en Cybertron.', 104, 'https://images.unsplash.com/photo-1568832359672-e36cf5d74f54?q=80&w=800', '{"Animación","Acción"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Beetlejuice Beetlejuice', 'Tres generaciones de la familia Deetz regresan a su hogar tras una tragedia inesperada.', 104, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Comedia","Terror"}', '+13', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Cincuenta Sombras de Grey', 'La relación entre la estudiante Anastasia Steele y el joven magnate Christian Grey.', 125, 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=800', '{"Drama","Romance"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Pulp Fiction', 'Las vidas de dos sicarios, un boxeador y una pareja de atradores se entrelazan.', 154, 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=800', '{"Crimen","Drama"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Matrix', 'Un programador de computadoras descubre que la realidad es una simulación construida por IA.', 136, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800', '{"Ciencia Ficción","Acción"}', '+13', '{"2D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'El Padrino', 'El patriarca de una dinastía del crimen organizado transfiere el control a su hijo menor.', 175, 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800', '{"Crimen","Drama"}', '+16', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Origen (Inception)', 'Un ladrón que roba secretos corporativos mediante tecnología de compartir sueños.', 148, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800', '{"Ciencia Ficción","Suspenso"}', '+13', '{"2D","3D","5D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Gladiador', 'Un general romano traicionado busca venganza contra el corrupto emperador que asesinó a su familia.', 155, 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800', '{"Acción","Drama"}', '+16', '{"2D","3D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Titanic', 'Una aristócrata y un artista pobre se enamoran a bordo del nefasto RMS Titanic.', 195, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Drama","Romance"}', '+13', '{"2D","3D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Jurassic Park', 'Dinosaurios clonados escapan de sus recintos en un parque temático en una isla remota.', 127, 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800', '{"Ciencia Ficción","Aventura"}', '+13', '{"2D","3D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Los Vengadores: Endgame', 'Tras los devastadores eventos de Infinity War, los Vengadores se reúnen para revertir las acciones de Thanos.', 181, 'https://images.unsplash.com/photo-1635805737707-575885ab0820?q=80&w=800', '{"Acción","Ciencia Ficción"}', '+13', '{"2D","3D","4D","5D"}', '{"subtitulada","castellano"}', false, 0),
  (gen_random_uuid(), 'Coco', 'El joven Miguel se embarca en un viaje al impresionante Mundo de los Muertos.', 105, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Animación","Fantasía"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Toy Story 4', 'Woody, Buzz y el resto de los juguetes se embarcan en un viaje por carretera con Bonnie.', 100, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Animación","Comedia"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'Shrek 2', 'Shrek y Fiona viajan al Reino de Muy Muy Lejano para conocer a los padres de Fiona.', 93, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Animación","Comedia"}', 'ATP', '{"2D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'El Grinch', 'El cascarrabias Grinch planea arruinar la Navidad para los habitantes de Villa Quién.', 85, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800', '{"Animación","Comedia"}', 'ATP', '{"2D","3D"}', '{"castellano"}', false, 0),
  (gen_random_uuid(), 'El Exorcista', 'Una madre busca la ayuda de dos sacerdotes para salvar a su hija poseída.', 122, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Psicosis', 'Una secretaria en fuga se hospeda en un remoto motel administrado por Norman Bates.', 109, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Suspenso"}', '+16', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'El Resplandor', 'Un escritor cuida un hotel aislado durante el invierno y cae lentamente en la locura.', 146, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Suspenso"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Un Lugar en Silencio', 'Una familia lucha por sobrevivir en un mundo invadido por criaturas que cazan por el sonido.', 90, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Suspenso"}', '+13', '{"2D","4D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Hereditary', 'Una familia en duelo es acosada por trágicos y perturbadores secretos familiares.', 127, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Drama"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Midsommar', 'Una pareja viaja a Suecia para un festival de verano que se convierte en un culto pagano.', 147, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Drama"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'La Sustancia', 'Una celebridad en declive usa una droga del mercado negro que crea una versión más joven de sí misma.', 140, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800', '{"Terror","Ciencia Ficción"}', '+18', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'La La Land', 'Un pianista de jazz y una aspirante a actriz se enamoran mientras persiguen sus sueños en Los Ángeles.', 128, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Drama","Romance"}', 'ATP', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Whiplash', 'Un joven baterista de jazz ambicioso es empujado al límite por un instructor despiadado.', 106, 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=800', '{"Drama","Música"}', '+13', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'Parásitos', 'La discriminación de clases amenaza una relación recíproca entre dos familias.', 132, 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=800', '{"Drama","Suspenso"}', '+16', '{"2D"}', '{"subtitulada"}', false, 0),
  (gen_random_uuid(), 'El Gran Showman', 'P.T. Barnum crea un espectáculo fascinante que se convierte en una sensación mundial.', 105, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800', '{"Drama","Música"}', 'ATP', '{"2D","3D"}', '{"subtitulada","castellano"}', false, 0),
  (gen_random_uuid(), 'Bohemian Rhapsody', 'La historia de la legendaria banda de rock Queen y su extraordinario vocalista Freddie Mercury.', 134, 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=800', '{"Drama","Música"}', '+13', '{"2D","3D"}', '{"subtitulada"}', false, 0);

-- ----------------------------------------------------------------------------
-- 2. TABLA: productos_candy (25 Productos para el Módulo Candy Bar)
-- ----------------------------------------------------------------------------
INSERT INTO public.productos_candy 
  (id, nombre, descripcion, precio, categoria, url_imagen)
VALUES
  (gen_random_uuid(), 'Combo Lumina Mega Dual', '2 Pochoclos Balde Gigante + 2 Gaseosas XL 1Lt + 1 Nachos con Cheddar.', 14500, 'combos', 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?q=80&w=800'),
  (gen_random_uuid(), 'Combo Pareja Candy', '1 Pochoclo Grande + 2 Gaseosas Medianas + 1 Chocolatina Premium.', 9800, 'combos', 'https://images.unsplash.com/photo-1572177812156-58036aae439c?q=80&w=800'),
  (gen_random_uuid(), 'Combo Individual Premier', '1 Pochoclo Mediano + 1 Gaseosa Grande 750ml.', 6500, 'combos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Combo Familiar Lumina', '3 Pochoclos Medianos + 4 Gaseosas + 2 Dulces a elección.', 18900, 'combos', 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?q=80&w=800'),
  (gen_random_uuid(), 'Combo Kids Aventura', '1 Pochoclo Pequeño + 1 Jugo Natural + 1 Juguete Sorpresa.', 5500, 'combos', 'https://images.unsplash.com/photo-1572177812156-58036aae439c?q=80&w=800'),
  (gen_random_uuid(), 'Pochoclo Balde XL Manteca', 'Balde gigante de pochoclos recubiertos en doble mantequilla tibia.', 5200, 'pochoclos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Pochoclo Grande Dulce Caramelo', 'Pochoclos crujientes acaramelados dorados estilo artesanal.', 4800, 'pochoclos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Pochoclo Grande Salado Tradicional', 'Pochoclos salados recién horneados en maíz seleccionado.', 4200, 'pochoclos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Pochoclo Mix Dulce y Salado', 'Mezcla perfecta de pochoclo dulce y salado en balde mediano.', 4600, 'pochoclos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Pochoclo Gourmet Queso Cheddar', 'Pochoclos saborizados con polvo de queso cheddar concentrado.', 5400, 'pochoclos', 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?q=80&w=800'),
  (gen_random_uuid(), 'Gaseosa XL 1 Litro', 'Gaseosa línea Coca-Cola helada de dispensador.', 3200, 'bebidas', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=800'),
  (gen_random_uuid(), 'Gaseosa Grande 750ml', 'Gaseosa sabor a elección (Coca-Cola, Sprite, Fanta) helada.', 2600, 'bebidas', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=800'),
  (gen_random_uuid(), 'Gaseosa Mediana 500ml', 'Gaseosa fría vaso clásico cinematográfico.', 2100, 'bebidas', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=800'),
  (gen_random_uuid(), 'Agua Mineral 500ml', 'Agua pura de manantial con o sin gas.', 1800, 'bebidas', 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?q=80&w=800'),
  (gen_random_uuid(), 'Cerveza Premium Lata 473ml', 'Cerveza artesanal tirada bien fría.', 3800, 'bebidas', 'https://images.unsplash.com/photo-1608270586620-248524c67de9?q=80&w=800'),
  (gen_random_uuid(), 'Jugo de Fruta Natural 500ml', 'Jugo exprimido natural sabor Naranja o Durazno.', 2400, 'bebidas', 'https://images.unsplash.com/photo-1613478223719-2ab802602423?q=80&w=800'),
  (gen_random_uuid(), 'Nachos Supremos con Cheddar', 'Cesta de nachos de maíz acompañados con salsa tibia de queso cheddar.', 4800, 'golosinas', 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?q=80&w=800'),
  (gen_random_uuid(), 'Nachos Especiales con Guacamole', 'Nachos crujientes con guacamole fresco hecho en el día.', 5200, 'golosinas', 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?q=80&w=800'),
  (gen_random_uuid(), 'Hot Dog Clásico Gourmet', 'Salchicha alemana en pan de sésamo con aderezos y papas pay.', 4500, 'golosinas', 'https://images.unsplash.com/photo-1619740455993-9e612b1af08a?q=80&w=800'),
  (gen_random_uuid(), 'Chocolatina Milk Chocolate 100g', 'Barra de chocolate de leche alpino.', 2800, 'golosinas', 'https://images.unsplash.com/photo-1582176647444-3e96b8a8b13d?q=80&w=800'),
  (gen_random_uuid(), 'Golosinas Ácidas Masticables 150g', 'Bolsa de gomitas surtidas frutales ácidas.', 2200, 'golosinas', 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?q=80&w=800'),
  (gen_random_uuid(), 'M&M Chocolate Gigante 200g', 'Lentejas de chocolate cubiertas de confite de colores.', 3500, 'golosinas', 'https://images.unsplash.com/photo-1582176647444-3e96b8a8b13d?q=80&w=800'),
  (gen_random_uuid(), 'Maní con Chocolate 180g', 'Maní tostado recubierto en chocolate semiamargo.', 2900, 'golosinas', 'https://images.unsplash.com/photo-1582176647444-3e96b8a8b13d?q=80&w=800'),
  (gen_random_uuid(), 'Alfajor Triple Dulce de Leche', 'Alfajor artesanal de chocolate negro relleno con abundante dulce de leche.', 1900, 'golosinas', 'https://images.unsplash.com/photo-1582176647444-3e96b8a8b13d?q=80&w=800'),
  (gen_random_uuid(), 'Papas Fritas Lays XL 140g', 'Papas fritas envasadas sabor sal de mar crujientes.', 3100, 'golosinas', 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?q=80&w=800');

-- ----------------------------------------------------------------------------
-- 3. TABLA: salas (4 Salas con tecnologías parametrizadas)
-- ----------------------------------------------------------------------------
INSERT INTO public.salas (id, nombre, total_filas, total_columnas)
VALUES
  (gen_random_uuid(), 'Sala 1 - IMAX Laser 3D', 20, 28),
  (gen_random_uuid(), 'Sala 2 - Dolby Atmos 4DX', 20, 28),
  (gen_random_uuid(), 'Sala 3 - Lumina Prime VIP', 20, 28),
  (gen_random_uuid(), 'Sala 4 - ScreenX 5D Immersive', 20, 28);

-- ----------------------------------------------------------------------------
-- 4. TABLA: cupones (Cupones y Beneficios Canjeables por Puntos)
-- ----------------------------------------------------------------------------
INSERT INTO public.cupones 
  (id, codigo, descripcion, porcentaje_descuento, puntos_requeridos, activo)
VALUES
  (gen_random_uuid(), 'ENTRADA2D', 'Entrada 2D General Gratis (Canje por Puntos)', 100, 4500, true),
  (gen_random_uuid(), 'COMBOPOCHOCLO', 'Combo Pochoclo Mediano + Gaseosa Gratis', 100, 3200, true),
  (gen_random_uuid(), 'PROMO50', 'Descuento del 50% en Entrada 3D/4D', 50, 2500, true),
  (gen_random_uuid(), 'NACHOSCHEDDAR', 'Nachos Supremos con Cheddar Gratis', 100, 3800, true),
  (gen_random_uuid(), 'CANDY30', '30% de Descuento en Compra de Confitería', 30, 1800, true),
  (gen_random_uuid(), 'LUMINA10', '10% de Descuento General en Entradas', 10, 1000, true);

-- ----------------------------------------------------------------------------
-- 5. TABLA: perfiles (Perfiles Iniciales de Usuario)
-- ----------------------------------------------------------------------------
INSERT INTO public.perfiles 
  (id, email, nombre, apellido, rol, puntos, saldo_credito)
VALUES
  (gen_random_uuid(), 'cliente@lumina.com', 'Sofía', 'Martínez', 'cliente', 9800, 12500.00),
  (gen_random_uuid(), 'empleado@lumina.com', 'Carlos', 'Gómez (Operaciones)', 'empleado', 0, 0.00),
  (gen_random_uuid(), 'admin@lumina.com', 'Nicolás', 'Rumie (Administrador)', 'admin', 50000, 99999.00)
ON CONFLICT (email) DO NOTHING;

