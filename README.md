# Fotaza

Fotaza es una aplicación web desarrollada como Trabajo Práctico Integrador para la materia **Programación Web II** de la Tecnicatura Universitaria en Desarrollo de Software.

La aplicación consiste en una plataforma de fotografía en la que los usuarios pueden publicar imágenes, interactuar con otras publicaciones, seguir perfiles, valorar imágenes, realizar comentarios, crear colecciones, enviar mensajes y realizar denuncias.

El sistema también incorpora un rol de **validador**, encargado de gestionar denuncias y moderar perfiles, publicaciones y comentarios.

---

## Tecnologías utilizadas

### Backend
- Node.js
- Express.js
- Express Session

### Base de datos
- PostgreSQL
- Sequelize ORM

### Frontend
- Pug
- HTML
- CSS
- Bootstrap
- Bootstrap Icons

### Seguridad
- bcrypt
- Sesiones mediante `express-session`

### Gestión de archivos
- Multer

### Despliegue
- Render
- PostgreSQL alojado en Neon

---

## Arquitectura del proyecto

El proyecto utiliza una arquitectura basada en la separación de responsabilidades:

- **Routes:** reciben las solicitudes HTTP y las derivan al controlador correspondiente.
- **Controllers:** contienen la lógica de negocio y procesan las solicitudes.
- **Models:** representan las entidades de la aplicación y su relación con la base de datos mediante Sequelize.
- **Views:** contienen las vistas Pug que se muestran al usuario.
- **Middlewares:** permiten ejecutar lógica intermedia durante el procesamiento de las solicitudes.
- **Utils:** contiene funciones auxiliares reutilizables.

---

## Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/alcarazfatima/proyectoIntegrador.git
cd proyectoIntegrador
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar las variables de entorno

Crear un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example`.

Ejemplo:

```env
PORT=3000

DB_NAME=nombre_de_base_de_datos
DB_USER=usuario
DB_PASSWORD=contraseña
DB_HOST=localhost
DB_PORT=5432
DB_SSL=false

SESSION_SECRET=clave_secreta
```

Las credenciales deben corresponder a la instalación o instancia de PostgreSQL utilizada.

---

## Inicialización de la base de datos

El proyecto incluye el script `dbinit.js`, encargado de crear la estructura inicial de la base de datos y cargar datos de prueba.

Para ejecutar la inicialización:

```bash
npm run db:init
```

Este proceso utiliza Sequelize para:

1. Eliminar la estructura anterior.
2. Crear nuevamente las tablas.
3. Aplicar las relaciones definidas en los modelos.
4. Crear usuarios de prueba.
5. Crear una publicación de prueba.
6. Crear una imagen.
7. Crear un comentario de prueba.

**Importante:** el comando `db:init` utiliza `force: true`, por lo que debe utilizarse únicamente cuando se desea reinicializar la base de datos de prueba.

---

## Ejecución

Para iniciar la aplicación:

```bash
npm start
```

Durante el desarrollo también se puede utilizar:

```bash
npm run dev
```

La aplicación queda disponible en:

```text
http://localhost:3000
```

---

## Usuarios de prueba

El script de inicialización genera los siguientes usuarios:

### Usuario validador

```text
Email: fatima@fotaza.com
Contraseña: fatima
Rol: validador
```

### Usuario común

```text
Email: martin@fotaza.com
Contraseña: martin
Rol: usuario
```

---

# Funcionalidades principales

## Autenticación y usuarios

Los usuarios pueden:

- Registrarse.
- Iniciar sesión.
- Cerrar sesión.
- Acceder como usuario anónimo.
- Consultar perfiles.
- Seguir y dejar de seguir usuarios.
- Modificar su información.
- Tener un perfil activo o dado de baja.

Las contraseñas se almacenan utilizando `bcrypt`, evitando guardar la contraseña original directamente en la base de datos.

La autenticación se mantiene mediante sesiones utilizando `express-session`.

---

## Publicaciones

Los usuarios pueden:

- Crear publicaciones.
- Agregar título y descripción.
- Subir imágenes.
- Seleccionar la licencia de las imágenes.
- Editar publicaciones.
- Permitir o cerrar los comentarios.
- Consultar publicaciones activas.

Las imágenes se almacenan en la base de datos como datos binarios (`BLOB` en Sequelize/PostgreSQL).

---

## Valoraciones

Los usuarios pueden valorar las imágenes mediante una puntuación de 1 a 5.

El sistema:

- registra la valoración del usuario;
- evita valoraciones duplicadas;
- impide valorar imágenes de publicaciones que ya no están activas;
- calcula el promedio y cantidad de valoraciones;
- muestra la información de valoración en las publicaciones y perfiles.

---

## Comentarios

Los usuarios pueden:

- Comentar publicaciones.
- Consultar comentarios.
- Cerrar o volver a habilitar los comentarios de sus propias publicaciones.
- Denunciar comentarios.

Cuando una publicación tiene los comentarios cerrados, no se permiten nuevos comentarios.

---

## Seguimiento

Los usuarios pueden:

- Seguir otros perfiles.
- Dejar de seguir perfiles.
- Consultar contenido relacionado con las personas que siguen.

El sistema evita seguir al propio usuario.

---

## Búsqueda

La aplicación permite realizar búsquedas de publicaciones y usuarios utilizando diferentes criterios.

Los resultados se obtienen consultando la base de datos mediante Sequelize.

---

## Colecciones

Los usuarios pueden:

- Crear colecciones.
- Guardar publicaciones dentro de una colección.
- Crear una colección y guardar una publicación simultáneamente.
- Quitar publicaciones.
- Eliminar colecciones.
- Consultar sus colecciones.

---

## "Me interesa" y mensajería

Los usuarios pueden indicar que una publicación les interesa.

Esta acción genera un mensaje inicial relacionado con la publicación y permite continuar la comunicación mediante el sistema de mensajería.

El sistema permite:

- Consultar conversaciones.
- Enviar mensajes.
- Leer mensajes.
- Identificar mensajes no leídos.

---

## Notificaciones

El sistema genera notificaciones relacionadas con diferentes acciones, entre ellas:

- Nuevos seguidores.
- Comentarios.
- Valoraciones.
- Intereses.
- Denuncias de publicaciones.
- Denuncias de comentarios.

Las notificaciones pueden marcarse como leídas y el sistema muestra la cantidad de notificaciones pendientes.

---

# Sistema de denuncias y moderación

Fotaza incorpora un sistema de moderación mediante denuncias.

Se pueden denunciar:

- Perfiles.
- Publicaciones.
- Comentarios.

El sistema valida que:

- El usuario esté autenticado.
- No pueda denunciarse a sí mismo.
- El autor de una publicación no pueda denunciarla.
- Un usuario no pueda denunciar repetidamente el mismo contenido mientras la denuncia anterior siga pendiente.
- Solo puedan denunciarse publicaciones y comentarios activos.

---

## Moderación de publicaciones

Cuando una publicación alcanza el número establecido de denunciantes diferentes, pasa a ser considerada para revisión por el validador.

El validador puede:

- Desestimar las denuncias.
- Dar de baja la publicación.

Cuando una publicación es dada de baja, deja de mostrarse como publicación activa.

Además, el sistema controla la cantidad de publicaciones eliminadas de un usuario y puede desactivar su perfil cuando alcanza el límite establecido por el sistema.

---

## Moderación de perfiles

El validador puede consultar los perfiles denunciados y:

- Desestimar las denuncias.
- Dar de baja un perfil.

Un perfil dado de baja no puede iniciar sesión y deja de estar disponible para determinadas operaciones dentro de la aplicación.

---

## Moderación de comentarios

Las denuncias de comentarios son gestionadas desde un panel específico.

El autor de la publicación puede:

- Desestimar la denuncia.
- Eliminar el comentario denunciado.

La eliminación del comentario se realiza de forma lógica, manteniendo la información necesaria para gestionar las denuncias asociadas.

---

# Feed y publicaciones destacadas

El Home presenta publicaciones activas y permite explorar contenido.

El sistema considera como destacada una publicación cuando posee al menos una imagen que cumple simultáneamente:

- Un promedio de valoración igual o superior a 4.
- Al menos 3 valoraciones.

El feed combina publicaciones destacadas con publicaciones normales para mantener variedad y evitar que solamente aparezcan las publicaciones mejor valoradas.

También existe un feed relacionado con los usuarios seguidos.

---

# Base de datos y Sequelize

El proyecto utiliza **Sequelize como ORM** para trabajar con PostgreSQL.

Los principales modelos son:

- `User`
- `Post`
- `Image`
- `Comment`
- `Rating`
- `Tag`
- `Follow`
- `Report`
- `Notification`
- `Collection`
- `Message`

Las relaciones entre modelos se encuentran centralizadas en:

```text
models/sync.js
```

Entre las relaciones implementadas se encuentran:

- Usuario → Publicaciones
- Publicación → Imágenes
- Publicación → Comentarios
- Usuario → Seguidores / Seguidos
- Imagen → Valoraciones
- Usuario → Colecciones
- Colección ↔ Publicaciones
- Usuario → Mensajes
- Usuario → Notificaciones
- Publicación → Mensajes relacionados

---

# Variables de entorno

Las credenciales y datos sensibles se configuran mediante variables de entorno.

El archivo `.env` no debe compartirse ni subirse al repositorio.

Para facilitar la configuración se incluye:

```text
.env.example
```

---

# Despliegue

La aplicación se encuentra desplegada utilizando:

- **Render** para el servidor web.
- **Neon PostgreSQL** para la base de datos.

URL de la aplicación:

https://proyectointegrador-7xsy.onrender.com

---

# Trabajo práctico

Proyecto realizado para la materia:

**Programación Web II**

Tecnicatura Universitaria en Desarrollo de Software.

Ciclo lectivo: 2026.

Autora:

**Fátima Alcaraz**