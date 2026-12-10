# MaestroYa

App web que conecta a clientes con maestros verificados de electricidad, plomería, carpintería y tablaroca en Tampico, Madero y Altamira.

Hecha con **Next.js 16** y **Supabase** (base de datos, cuentas y fotos).

## Qué hace (MVP)

- **Clientes:** crean cuenta, eligen especialidad, describen el trabajo con fotos, reciben cotizaciones, contratan, siguen el avance, confirman y califican.
- **Maestros:** se registran con sus especialidades, quedan "en revisión" hasta que un admin los verifica, ven solicitudes nuevas, envían cotizaciones y avanzan el estado del trabajo (en camino → en proceso → terminado). Ven lo que reciben después de la comisión del 15 %.
- **Seguridad:** reglas RLS en la base de datos. Un usuario no puede cambiarse de rol, un maestro no puede auto-verificarse, y los cambios de estado solo siguen el orden permitido.

- **Pagos:** al terminar el trabajo el cliente paga con Mercado Pago (Checkout Pro). El webhook `/api/mercadopago` confirma el pago con la API y marca el servicio como pagado. Sin credenciales de Mercado Pago, el pago se simula (modo prueba).
- **Admin (`/admin`):** verificar o quitar verificación a maestros, ver todos los servicios y cancelarlos, y la lista de pagos pendientes a maestros (mano de obra − 15 % + material) para marcarlos como pagados.

## Cómo ponerla a funcionar

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta todo `supabase/schema.sql`.
3. Copia `.env.example` como `.env.local` y llena la URL, la *anon key* y la *service role key* (Project Settings → API). Para pagos reales agrega tu `MERCADOPAGO_ACCESS_TOKEN`.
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
6. Para el mapa en tiempo real, ejecuta también `supabase/mapa.sql` en el SQL Editor.
7. Entra a `/admin` para verificar maestros y administrar servicios y pagos.

## Estructura

- `supabase/schema.sql`: tablas, reglas de seguridad y funciones.
- `src/app/`: páginas (inicio, registro, solicitar, mis-servicios, maestro, cuenta).
- `src/lib/`: conexión a Supabase y constantes (especialidades, ciudades, comisión).
