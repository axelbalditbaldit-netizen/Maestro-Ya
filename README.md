# MaestroYa

App web que conecta a clientes con maestros verificados de electricidad, plomería, carpintería y tablaroca en Tampico, Madero y Altamira.

Hecha con **Next.js 16** y **Supabase** (base de datos, cuentas y fotos).

## Qué hace (MVP)

- **Clientes:** crean cuenta, eligen especialidad, describen el trabajo con fotos, reciben cotizaciones, contratan, siguen el avance, confirman y califican.
- **Maestros:** se registran con sus especialidades, quedan "en revisión" hasta que un admin los verifica, ven solicitudes nuevas, envían cotizaciones y avanzan el estado del trabajo (en camino → en proceso → terminado). Ven lo que reciben después de la comisión del 12 %.
- **Seguridad:** reglas RLS en la base de datos. Un usuario no puede cambiarse de rol, un maestro no puede auto-verificarse, y los cambios de estado solo siguen el orden permitido.

Pendiente (paso 3): pagos en línea reales y panel de administración.

## Cómo ponerla a funcionar

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta todo `supabase/schema.sql`.
3. Copia `.env.example` como `.env.local` y pon la URL y la *anon key* (Project Settings → API).
4. Instala y arranca:
   ```bash
   npm install
   npm run dev
   ```
   Abre http://localhost:3000
5. Para hacerte administrador, regístrate y luego en SQL Editor ejecuta:
   ```sql
   update profiles set role = 'admin' where id = (select id from auth.users where email = 'TU_CORREO');
   ```
6. Para verificar a un maestro (mientras no exista el panel de admin):
   ```sql
   update pros set verified = true where id = (select id from auth.users where email = 'CORREO_DEL_MAESTRO');
   ```

## Estructura

- `supabase/schema.sql`: tablas, reglas de seguridad y funciones.
- `src/app/`: páginas (inicio, registro, solicitar, mis-servicios, maestro, cuenta).
- `src/lib/`: conexión a Supabase y constantes (especialidades, ciudades, comisión).
