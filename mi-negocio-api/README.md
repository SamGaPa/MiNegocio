# Mi Negocio API

API Express + TypeScript + MySQL compatible para datos por usuario. El perfil activo es **TiDB Cloud**; TiDB es compatible con el protocolo MySQL que utiliza `mysql2`.

## Configuración local con TiDB Cloud

1. Copia `.env.example` como `.env`.
2. En TiDB Cloud, abre la instancia y selecciona **Connect**. Copia exactamente `Host`, `Port`, `User`, `Password` y `Database` en el `.env`. El usuario de TiDB incluye un prefijo, por ejemplo `abc123.root`; no lo sustituyas por solo `root`.
3. TiDB requiere TLS y la API lo mantiene con validación estricta. Si el diálogo de conexión entrega un certificado CA, guárdalo en `certs/tidb-ca.pem` solo de forma local y define `DB_SSL_CA_PATH=certs/tidb-ca.pem`. Si no lo entrega, deja esa variable sin definir para que Node use sus autoridades de certificación confiables.
4. Cambia `JWT_SECRET` por una cadena aleatoria de al menos 32 caracteres.
5. Instala dependencias: `npm install`.
6. Ejecuta las tablas: `npm run migrate`.
7. Inicia la API: `npm run dev`.

No subas `.env`, contraseñas ni certificados a Git.

## Aiven legacy

La configuración anterior de Aiven se conserva en `.env.aiven.legacy.example`. No se usa durante la operación con TiDB. Si Aiven se reactiva en el futuro, copia sus valores a un `.env` nuevo, utiliza `DB_PROVIDER=aiven` y vuelve a indicar su CA mediante `DB_SSL_CA_PATH`; no bajes `rejectUnauthorized` ni desactives TLS.

## Despliegue en Render

El servicio ya desplegado es `https://minegocioapi.onrender.com`. Render no debe conectarse al teléfono ni exponer MySQL: se conecta a TiDB mediante las variables de entorno del servicio.

1. En Render, abre el Web Service **mi-negocio-api** y entra a **Environment**.
2. Reemplaza los valores de base de datos por los de TiDB: `DB_PROVIDER=tidb`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`. Conserva `JWT_SECRET`, `JWT_EXPIRES_IN`, `RESEND_API_KEY`, `EMAIL_FROM` y `CORS_ORIGINS` existentes.
3. Si TiDB te proporcionó una CA, agrégala como **Secret File** con nombre `tidb-ca.pem` y define `DB_SSL_CA_PATH=/etc/secrets/tidb-ca.pem`. Si no hay CA adicional, elimina `DB_SSL_CA_PATH` de Render para que no apunte al archivo de Aiven que ya no existe.
4. Verifica que el directorio raíz sea `mi-negocio-api`, el comando de compilación sea `npm ci && npm run build` y el de inicio `npm start`.
5. Ejecuta **Manual Deploy → Deploy latest commit**. Cuando finalice, abre `https://minegocioapi.onrender.com/health`: debe responder `{"estado":"ok"}`.

Antes del primer despliegue con TiDB, ejecuta las migraciones. Puedes hacerlo con el SQL Editor de TiDB, en orden, usando los archivos de `migrations/`, o en tu computadora después de completar `.env` con TiDB mediante `npm run migrate`. La API no debe desplegarse contra una base vacía sin las tablas.

## Correo transaccional con Resend

Configura en el servidor `RESEND_API_KEY` con una clave de tipo **Sending access** y `EMAIL_FROM` con un remitente autorizado por Resend. Estas variables nunca van en Ionic ni en Git.

La migración `002_email_verification_and_recovery.sql` agrega la verificación de correo y una tabla de códigos de un solo uso. Ejecuta `npm run migrate` antes de desplegar una versión que use estas rutas. Los códigos se almacenan como hash; los de verificación vencen en 24 horas y los de recuperación en 15 minutos.

La API escucha por defecto en `http://localhost:3000`. El celular no debe conectarse directamente a TiDB/MySQL: usa la URL HTTPS pública de Render.

## Rutas iniciales

- `POST /api/v1/auth/registro`: crea usuario, guarda hash bcrypt y registra consentimiento del aviso de privacidad.
- `POST /api/v1/auth/login`: devuelve un JWT temporal.
- `POST /api/v1/auth/verificacion/solicitar` y `/confirmar`: reenvía o confirma el correo con un código temporal.
- `POST /api/v1/auth/recuperacion/solicitar` y `/confirmar`: permite restablecer la contraseña con un código temporal.
- `GET /api/v1/estado`: devuelve productos, gastos y movimientos del usuario del JWT.
- `POST /api/v1/estado/productos`, `/gastos`, `/movimientos`: registra información para el usuario autenticado.
- `PATCH /api/v1/estado/productos/:id`: actualiza nombre, categoría, mínimo y estado activo de un producto; el stock inicial no se modifica.
- `PATCH` y `DELETE /api/v1/estado/gastos/:id`: actualiza o elimina un gasto de la cuenta autenticada.
- `GET /health`: comprueba API y conexión a la base de datos.

Para las rutas de estado usa `Authorization: Bearer <token>`. Nunca conectes Ionic directamente a MySQL ni copies estas variables al frontend.
