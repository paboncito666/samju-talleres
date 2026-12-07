# SAMJU Talleres

Aplicación web para uso interno del administrador, recepción y mecánicos del
taller. Los clientes no acceden a la plataforma. La aplicación canónica está
en la raíz del repositorio y utiliza Next.js 16 App Router, React 19, TypeScript,
Tailwind CSS y Supabase.

## Inicio local

Requisitos: Node.js 22 o superior, npm y un proyecto Supabase.

```powershell
npm ci
New-Item -ItemType File .env.local
```

El repositorio no incluye un archivo de ejemplo. Escribe en `.env.local`
`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. El alta de personal y el seed requieren
`SUPABASE_SERVICE_ROLE_KEY` solo en el servidor; nunca la expongas al navegador
ni la subas a Git. En Vercel, configúrala como variable server-only para que el
administrador pueda enviar invitaciones.
Las credenciales OAuth de Google se configuran en el proveedor Google de
Supabase.

Para enviar al cliente el correo de **Listo para entrega**, configura también
estas variables solo de servidor (nunca con prefijo `NEXT_PUBLIC_`):

| Variable | Uso |
| --- | --- |
| `SMTP_HOST` | Servidor SMTP. |
| `SMTP_PORT` | Puerto; por defecto `587`. |
| `SMTP_SECURE` | `true` para TLS directo; si no se define, solo se usa con el puerto `465`. |
| `SMTP_USER` / `SMTP_PASSWORD` | Credenciales SMTP (usa una contraseña de aplicación). |
| `SMTP_FROM` | Remitente visible; por defecto `SMTP_USER`. |
| `SMTP_REPLY_TO` | Dirección de respuesta opcional. |

Sin estas variables la aplicación funciona, pero el aviso queda registrado como
«No enviado» en la orden. Después:

```powershell
npm run dev
```

Visita `http://localhost:3000`.

## Comandos

| Comando | Función |
| --- | --- |
| `npm run dev` | Desarrollo local |
| `npm run lint` | ESLint |
| `npm test` | Pruebas unitarias |
| `npm run type-check` | Comprobación de TypeScript |
| `npm run build` | Build de producción |
| `npm run seed:demo` | Carga datos ficticios (solo desarrollo) |

## Docker local

Instala Docker Desktop y crea `.env.local` con las variables descritas en
**Inicio local**. Desde la raíz:

```powershell
docker compose --env-file .env.local up --build
```

La aplicación estará en `http://localhost:3000`; `docker compose down` la
detiene. El contenedor usa una imagen de producción mínima, ejecuta Next.js
como usuario sin privilegios y consulta `/api/health`. Las claves públicas de
Supabase se incorporan al build del cliente; `SUPABASE_SERVICE_ROLE_KEY` y las variables `SMTP_*` se
mantienen como variables de entorno de ejecución y nunca se copia a la imagen.
Este Compose levanta la aplicación y se conecta al proyecto Supabase
configurado; no crea una instancia local de Supabase.

## Configuración de Supabase

Aplica en orden las migraciones de `supabase/migrations/` en el SQL Editor o
mediante la herramienta de migraciones elegida por el equipo. No se aplican al
desplegar la aplicación. Lee
[docs/supabase-dashboard.md](./docs/supabase-dashboard.md) antes de actualizar
un proyecto con datos o esquema existentes.

Activa correo/contraseña y Google OAuth en Supabase Auth, configura los
orígenes/redirects locales y de producción, y habilita Realtime para las tablas
indicadas en la documentación. El bucket de fotos es privado y aplica sus
propias políticas de Storage. Desactiva el registro público de usuarios: las
cuentas se crean desde **Personal → Invitar personal**, mediante invitación de
correo y activación de contraseña.

## Seed de demostración

Con las migraciones aplicadas, configura en `.env.local` URL, clave pública y
`SUPABASE_SERVICE_ROLE_KEY`. Desde PowerShell, confirma explícitamente que los
datos se insertarán en un proyecto de pruebas:

```powershell
$env:SEED_DEMO_CONFIRM = "YES"
npm run seed:demo
Remove-Item Env:SEED_DEMO_CONFIRM
```

El seed es upsert con identificadores estables y crea usuarios, perfiles,
vehículos (con tipo de placa y correo `@example.com`), órdenes, trabajos,
fotos de muestra, historial, notas, marcas y repuestos de inventario. Genera
contraseñas aleatorias que solo muestra en la ejecución. **No lo ejecutes en
producción.**

## Acceso y despliegue

El middleware verifica sesión, perfil activo y rol; las API Routes validan
entradas con Zod. RLS y triggers de PostgreSQL son la protección definitiva
para operaciones directas en Supabase.

Administradores y recepcionistas pueden registrar vehículos desde **Vehículos
→ Registrar vehículo**. La placa debe seguir un formato colombiano válido
(ABC123, ABC12D, ABC12 o 123ABC); remolques, placas diplomáticas y maquinaria
se registran marcando **Placa especial**. El correo del cliente es obligatorio.
Las órdenes se abren desde **Órdenes → Abrir orden**. Después
de crear una orden, su detalle permite cargar hasta seis fotos por lote,
clasificadas como entrada, proceso o salida. Para entregar una orden se requiere
al menos una foto de salida. El detalle permite editar los datos del vehículo,
gestionar trabajos específicos y consultar su avance. El historial ofrece
búsquedas de órdenes cerradas por placa, rango de fechas, tipo de servicio y
mecánico. El dashboard alerta las órdenes activas con tres días o más sin cambio
de estado. El detalle del vehículo reúne sus órdenes activas, fotos y enlace al
historial de servicios cerrados. La lista de vehículos muestra solo los que tienen
órdenes activas y permite filtrar por estado, mecánico y fechas; los demás se
consultan desde Historial.

Cuando el administrador cambia una orden a **Listo para entrega**, la
aplicación envía un correo al cliente y el detalle de la orden muestra si se
envió; administración y recepción pueden reenviarlo. La sección **Inventario**,
solo para administradores, muestra el stock de repuestos agrupado por marca de
vehículo y marca los repuestos con stock bajo o agotados.

El workflow de GitHub Actions ejecuta lint, pruebas, type-check, auditoría de
dependencias de producción y build en Pull Requests a `main` y `develop`, así
como en cada push a `main`. Tras pasar las comprobaciones, despliega producción
en Vercel. Configura los secretos `VERCEL_TOKEN`, `VERCEL_ORG_ID` y
`VERCEL_PROJECT_ID` en **Settings → Secrets and variables → Actions** de GitHub;
obtén los IDs del proyecto vinculado con `vercel link` o de `.vercel/project.json`.
Configura las variables de entorno de aplicación en los ajustes de Vercel.
Desactiva el despliegue automático de Git de Vercel para `main` para evitar
despliegues duplicados; la promoción de producción la controla el workflow.
