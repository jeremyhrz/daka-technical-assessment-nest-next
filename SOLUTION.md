# Solución — DAKA Technical Assessment

## Descripción General

Este proyecto implementa un visualizador de sprites de Pokémon en tiempo real, construido con una arquitectura full-stack usando **NestJS** (backend) y **Next.js** (frontend), contenedorizado con **Docker Compose** y asegurado siguiendo las directrices **OWASP** en toda la pila tecnológica.

---

## Decisiones Técnicas Clave

### 1. Docker — Construcciones Multi-Stage

Ambos servicios utilizan una **construcción Docker en dos etapas**:

| Etapa     | Propósito                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `builder` | Instalar todas las dependencias y compilar la aplicación                                                                                     |
| `runner`  | Copiar únicamente el artefacto compilado y las dependencias de producción, ejecutándose como un **usuario sin privilegios de root** (`node`) |

**Por qué esto importa:**

- La imagen de producción final **no contiene dependencias de desarrollo, ni código fuente, ni compiladores**, lo que reduce drásticamente su superficie de ataque y su tamaño.
- Ejecutar el proceso como un usuario sin root (`USER node`) es una práctica de seguridad en Docker que limita el impacto de cualquier eventual escape del contenedor.

---

### 2. Seguridad — Cumplimiento OWASP

#### Autenticación (REST)

| Riesgo                        | Implementación                                                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Almacenamiento de contraseñas | `bcrypt` con **10 salt rounds** (mínimo OWASP recomendado)                                                                                                                                                                                 |
| Enumeración de cuentas        | Los endpoints `register` y `login` devuelven mensajes genéricos idénticos (`"Invalid credentials"`) sin importar si el usuario existe, eliminando la posibilidad de inferir cuentas registradas                                            |
| Secreto JWT                   | `JWT_SECRET` se **valida al arrancar** el servidor dentro de `JwtModule.registerAsync`. Si la variable no está definida, el servidor lanza un error fatal y se niega a iniciar —no existe ningún valor de respaldo ni secreto hardcodeado— |
| Manejo de errores             | Todas las operaciones de autenticación están envueltas en bloques `try/catch` y solo exponen `UnauthorizedException` o `BadRequestException` con mensajes saneados                                                                         |

#### WebSocket Gateway

El `PokemonGateway` implementa **autenticación en el momento de la conexión**:

```typescript
async handleConnection(client: Socket) {
  try {
    const authHeader = client.handshake.headers.authorization;
    const token = authHeader?.split(' ')[1] || client.handshake.auth?.token;
    if (!token) throw new Error('Token missing');
    const payload = this.jwtService.verify(token, { secret: this.configService.get('JWT_SECRET') });
    client.data.user = payload; // Almacena usuario validado para los event handlers
  } catch {
    client.disconnect(); // Desconexión inmediata — no se sirve ningún dato
  }
}
```

Cualquier cliente que no pueda presentar un JWT válido y no expirado es **desconectado antes de que cualquier manejador de eventos llegue a ejecutarse**.

---

### 3. Frontend — Validación y Manejo de Estado

#### Validación de formularios con React Hook Form + Zod

Toda la entrada del usuario se valida **antes** de que llegue a la red mediante un esquema Zod. Esto garantiza:

- Las restricciones (longitudes mínimas, confirmación de contraseñas) se aplican del lado del cliente.
- El backend solo recibe peticiones bien formadas, reduciendo la superficie de ataque.

```typescript
const loginSchema = z.object({
  username: z.string().min(1, "El nombre de usuario es obligatorio"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});
```

#### Zustand + Persistencia del Token en Cookies

El JWT se almacena en una **cookie del navegador** (mediante `js-cookie`) en lugar de `localStorage`:

- Las cookies se envían automáticamente en cada petición.
- Son legibles por el **Proxy de Next.js** (equivalente al anterior middleware), que aplica la protección de rutas en el servidor antes de que la página sea renderizada —una garantía más robusta que los guards solo del lado del cliente—.

#### Protección de Rutas — `src/proxy.ts` (Next.js 16)

`src/proxy.ts` intercepta todas las peticiones a `/dashboard` y a `/login`/`/register` (Next.js 16 renombró el archivo de `middleware.ts` a `proxy.ts` y la función exportada de `middleware` a `proxy`):

- Acceso no autenticado a `/dashboard` → **redirección a `/login`**.
- Acceso de un usuario ya autenticado a las páginas de auth → **redirección a `/dashboard`** (evita el doble inicio de sesión).

---

### 4. Comunicación en Tiempo Real (Socket.IO)

El Dashboard se conecta al gateway WebSocket de NestJS y gestiona tres eventos bidireccionales:

| Evento (emitido) | Evento (escuchado) | Descripción                                |
| ---------------- | ------------------ | ------------------------------------------ |
| `request-sprite` | `sprite-served`    | Obtener y mostrar un Pokémon aleatorio     |
| `delete-sprite`  | `sprite-deleted`   | Eliminar un sprite específico por su ID    |
| —                | `error`            | Manejo de errores sin colapsar la interfaz |

El JWT se envía tanto en `auth.token` como en `extraHeaders.Authorization` para garantizar la compatibilidad con las diferentes configuraciones de adaptadores de NestJS.

---

## Variables de Entorno

Consulta el archivo [`.env.example`](./.env.example) para ver todas las variables requeridas. Cópialo a `.env` antes de ejecutar el proyecto:

```bash
cp .env.example .env
```

## Ejecución del Proyecto

```bash
# Entorno de desarrollo
docker compose -f docker-compose.dev.yml up --build

# Los servicios estarán disponibles en:
# Backend API  → http://localhost:3000
# Frontend     → http://localhost:3001
# Base de datos → localhost:5432
```
