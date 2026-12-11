# 07 · Auditoría profunda del proceso de comanda (segunda vuelta)

Fecha: 2026-12-10 · Revisa lo corregido desde la [primera auditoría](06-auditoria-comandas.md), busca fallos nuevos y prueba todo en vivo.
Código auditado: commit `a0260b6` (incluye `30bc82b`, «corrige el registro, los precios y la consulta de comandas»).
Continúa en el [informe 08](08-auditoria-final-comandas.md). Scripts para repetir las pruebas: [`auditoria-comandas/`](auditoria-comandas/) (ver su `LEEME.md`).

## 1. Resumen

De los 28 hallazgos de la primera auditoría, **13 quedaron corregidos o reemplazados**, y 15 siguen abiertos (11 con severidad y 4 informativos).
Esta vuelta encontró **11 hallazgos nuevos**. Al cerrar la auditoría había **26 abiertos**; tras las correcciones del mismo día quedan **16** (ver «Seguimiento de las correcciones»).

| Severidad | Abiertos | Cuáles |
|---|---|---|
| Alta | 4 | Reimprimir sin clave (B-02), clave del autorizador adivinable (B-03), **cuenta bloqueada para siempre tras una falla del servicio (N-01)** y **clave de envío pendiente tras un error interno (N-02)** |
| Media | 9 | Autoaprobación (B-04), filas huérfanas (B-15), textos e insumos sin pantalla (F-04), base apagada sin reinicio (O-01), 500 con la base caída (N-03), archivos temporales en el repositorio (N-04), **la carpeta de trabajo del frontend no coincide con el último commit (N-05)**, dependencia de `/data/app` (N-09), bloqueo del login por usuario (N-10) |
| Baja | 8 | Productos a Bs 0 (B-08), pantallas pequeñas (F-05, F-06), accesibilidad (F-07), cuenta cerrada (F-08), prueba frágil (N-06), envío sin clave (N-07), tabla de intentos sin límite (N-08) |
| Informativa | 5 | F-09, F-10, F-11, O-02 y límite general de uso (N-11) |

Lo más importante:

1. **Lo corregido funciona.** La idempotencia, los precios por cuenta, la deshabilitación del reintento ajeno, el tiempo de espera de 75 s y el aviso al retroceder
   se probaron en vivo y se comportan como se documenta.
2. **La corrección de «resultado incierto» creó un bloqueo nuevo (N-01 y N-02):** una falla del servicio, o incluso un error interno antes de enviar nada,
   deja la cuenta sin poder registrar más comandas desde ese navegador, sin salida en la pantalla.
3. **La carpeta `rt300-frontend` de este equipo no tiene todas las correcciones (N-05):** 11 archivos están en la versión anterior a `30bc82b`.
   Lo probado en pantalla fue el commit, servido desde una copia limpia.

### Seguimiento de las correcciones (2026-12-10)

Se corrigieron **N-01 a N-10**; N-11 queda como informativa. Estado al cierre de ese día: **16 abiertos** (Alta 2: B-02 y B-03; Media 4; Baja 5; Informativa 5). Después se corrigieron o mitigaron los que quedaban: ver el [informe 08](08-auditoria-final-comandas.md).

| Id | Lado | Corrección | Dónde |
|---|---|---|---|
| N-01, N-02 | Backend | La clave queda pendiente solo si el servicio falló después de invocarse (`GatewayError`). Cualquier otro error, incluido el rechazo `COMANDA_RECHAZADA` y una caída de la base, borra el intento. Nuevo `POST /folios/{nfol}/cuentas/{ncta}/comandas/intento/descartar` (solo si está `sin_confirmar`; `409 INTENTO_REGISTRADO` si ya se registró) | `modules/comandas/intentos.py`, `routes.py` |
| N-01 | Frontend | El navegador borra la clave ante cualquier fallo definitivo (todo menos red, 502, 504 y `COMANDA_PENDIENTE`). El aviso de intento pendiente suma **Descartar intento**, con confirmación | `pedidos/api.ts`, `ComandaPage.tsx` |
| N-03, N-09 | Backend | Manejadores globales: fallo de conexión de la base → `503 BASE_DE_DATOS_NO_DISPONIBLE` en todas las rutas; error de SQLite local → `503 ALMACEN_LOCAL_NO_DISPONIBLE`. `/health` informa `datos` (escritura en la carpeta local) y marca `degraded` si falla | `core/error_handlers.py`, `app/__init__.py` |
| N-03 | Frontend | Mensajes en español para los códigos nuevos y los de comandas | `lib/mensajesError.ts` |
| N-07 | Backend | `Idempotency-Key` es obligatoria al enviar una comanda (`422` si falta o es inválida). El frontend ya la enviaba siempre | `routes.py` |
| N-08 | Backend | La tabla `intentos` guarda la fecha de creación (migra la tabla existente) y elimina intentos de más de 7 días | `intentos.py` |
| N-10 | Backend | El límite de 10 por 10 minutos por usuario solo cuenta los ingresos fallidos (401) | `auth/routes.py` |
| N-04 | Repositorio | Se borró `rt300-backend/.pytest-comandas-rt300/` del disco y se agregó a `rt300-backend/.gitignore`. Los 35 archivos siguen en el índice de git: al hacer commit aparecerán como eliminados | `.gitignore` |
| N-05 | Frontend | Los 11 archivos se igualaron a mano con el commit `a0260b6` (sin usar git para restaurar) | varios |
| N-06 | Frontend | La prueba «tras agotar la espera…» usa espera de 1,5 s y respuesta de 2,5 s, y compara la clave desde el interceptor de Axios | `api.test.ts` |

Verificación: backend 321 pruebas pasan (13 omitidas) y `ruff` limpio en `app` y `tests`; frontend 160 de 160 pruebas, `tsc` y `eslint` sin errores.
En vivo contra el servidor local: envío sin clave → 422; descartar una clave inexistente → `sin_registro`; `/health` → `datos: true`.

## 2. Entorno y método

- Backend: Docker, `GATEWAY_MODE=fake`. Para fallas del servicio se usó una segunda instancia (`rt300-auditoria`, puerto 5001) con la misma base
  y un servicio de comandas falso controlable (`servidor-controlable.py`): `ok`, `caido`, `rechaza`, `error`, `lento:N`.
- Base `tbpos_new` en `rt-axon-db`. Estaba encendida; se apagó y encendió tres veces para probar la caída de la base.
- Frontend: el commit `a0260b6` extraído con `git archive` a una carpeta temporal y servido con Vite apuntando a la instancia de auditoría.
- Usuarios de prueba GP1, GP3, GP4 (garzones) y GP2 (administrador).
- Se dio acceso total para escribir en la base; todo lo escrito se borró (sección 8).

## 3. Estado de los 28 hallazgos anteriores

| ID | Hallazgo | Estado | Evidencia de esta vuelta |
|---|---|---|---|
| B-01 | Reintentar una transacción ajena | **Corregido** | `POST /comandas/{ntmp}/reintentar` responde `409 REINTENTO_NO_SEGURO` (con cuerpo válido), 422 sin cuerpo, 401 sin token. Queda código sin uso en `guardar.py:45` (`reintentar`) |
| B-02 | Reimprimir sin clave | **Persiste** | `administrar.py:59`. En vivo: reimprimir sobre una comanda real de HPB01 con autorizador `GP2` y sin clave → 200 |
| B-03 | Clave del autorizador con colisiones | **Persiste** | `legacy_password.py` sin cambios. En vivo: eliminar con la clave `111818` para un usuario cuya clave es `123456` → 200. Tras 14 intentos erróneos aún no hay 429 |
| B-04 | El solicitante puede autorizarse | **Persiste** | En vivo: el garzón GP4 autorizó su propia eliminación → 200 |
| B-05 | Doble envío crea dos comandas | **Corregido** (con `Idempotency-Key`) | Ver sección 4. Resta N-07 |
| B-06 | Error del servicio sin salida en pantalla | **Reemplazado** | El reintento se cambió por «Verificar registro»; ese mecanismo tiene el defecto N-01 |
| B-07 | Precio mostrado distinto al cobrado | **Corregido** | La lista por cuenta (`?folio=&cuenta=`) y `precio_visto` → `409 PRECIO_CAMBIO`. No hay en esta base clientes con lista distinta de 0 ni precios en dólares, así que el cálculo de listas y monedas se comprobó por código y por los tests |
| B-08 | Productos a Bs 0 | **Persiste** | `11008 CALDO DE PECHO` con `precio_visto: 0` → 201 |
| B-09 | Mensaje confuso de producto inexistente | **Corregido** | Ahora `PLATO_NO_EXISTE: El producto NOEXISTE no existe en el catálogo…` |
| B-10 | Base caída → 500 en el login | **Corregido solo en el login** | `POST /auth/login` → 503 `BASE_DE_DATOS_NO_DISPONIBLE`. El resto sigue en 500 (N-03) |
| B-11 | Lint | **Corregido** | `ruff check app tests` sin errores |
| B-12 | Documentación contradictoria | **Corregido** | README, `01-backend-flask.md` y `02-frontend-react.md` describen `Idempotency-Key`, `/intento`, el reintento deshabilitado y que solo eliminar pide clave |
| B-13 | Mesa sin comandas → 404 | **Corregido** | Ahora `200` con listas vacías. Una mesa equivocada sigue en 404 `SIN_COMANDAS` |
| B-14 | Centro `0` por defecto | n/a (era un error de la primera lectura) | — |
| B-15 | Filas huérfanas en `rttmp` | **Persiste** | Una falla del servicio deja las filas (312848 a 312850 en la prueba) y ahora además la clave queda pendiente (N-01) |
| F-01 | Pantalla se rinde a los 20 s | **Corregido** | `api.ts`: `TIEMPO_ENVIO_COMANDA_MS = 75_000`. En pantalla, con un servicio de 25 s, esperó **26,5 s** y registró |
| F-02 | Atrás del navegador descarta sin avisar | **Corregido** | `history.back()` con un producto abre «¿Salir sin registrar?» y se queda en la comanda |
| F-03 | Extras sin subsección | **Corregido** | `ExtrasProductoModal.tsx`: `sinContexto = !seccion`; tests nuevos. Sin extras en la base para probarlo en vivo |
| F-04 | Textos e insumos sin pantalla | **Persiste** | La API acepta `textos` e `insumos`; la pantalla no los envía |
| F-05 | Tablet horizontal 975×440 | **Persiste** | La lista mide 186 px |
| F-06 | Tablet vertical 768×1024 | **Persiste** | La página desborda 25 px |
| F-07 | Tarjeta sin rol ni teclado | **Persiste** | `TarjetaProducto.tsx:21` |
| F-08 | Cuenta liquidada abre la comanda | **Persiste** | `ComandaPage.tsx` no revisa `liquidada` |
| F-09 a F-11 | Informativos | Sin cambios | — |
| O-01 | `rt-axon-db` sin reinicio automático | **Persiste** | `restart=no` |
| O-02 | Frontend sin servidor | Informativo | — |

## 4. Lo que se probó en vivo y funciona

**Idempotencia** (`idempotencia.mjs`, servicio simulado):

| Prueba | Resultado |
|---|---|
| Mismo envío y misma clave | 201 con la **misma** transacción (312841); no se duplica |
| Misma clave, otro contenido | 409 `INTENTO_DISTINTO` |
| Seis envíos paralelos con la misma clave | un 201 y cinco 409 `COMANDA_PENDIENTE` |
| Claves inválidas (mayúsculas, 31 caracteres, no hexadecimal, vacía, con espacios) | 422 |
| Consulta `GET …/intento` | `registrada`, `sin_registro`, `sin_confirmar` según el caso |
| Otro usuario con la misma clave | se trata aparte (la clave está atada a local, usuario, folio y cuenta) |
| Falla de validación y luego misma clave con datos válidos | la clave se libera: 201 |
| Envío lento (35 s) y un segundo envío a los 3 s | 409 mientras dura; al terminar, 201 y `registrada` |
| Tres clics seguidos en «Sí, registrar» en pantalla | una sola llamada al servicio |

**Precios** (`precios-y-reintento.mjs`): lista por cuenta con 422 para folio/cuenta inválidos, 403 de otro local, 404 de cuenta cerrada; `precio_visto` igual → 201,
distinto, 0, negativo o 3,0000001 → 409 `PRECIO_CAMBIO`; texto → 422. Las listas de cuenta no se guardan en el navegador (`staleTime: 0`, sin `Cache-Control`).

**Servicio simulado** (`servicio-simulado.mjs`): caído → 502; rechaza → 400 `COMANDA_RECHAZADA`; error inesperado → 502; en ningún caso el servicio se vuelve a llamar con la misma clave
(la tabla de llamadas del servicio falso muestra una sola por intento).

**Pantalla:** tarjeta suma al tocar, `−` y `+`, tope de 99 y de 100 productos, nota, centro, vista previa, confirmación, borrador que sobrevive a F5, barra inferior en celular (390×800) sin desbordes.

## 5. Hallazgos nuevos y abiertos importantes

### N-01 · Alta · CORREGIDO · Después de una falla del servicio, la cuenta queda bloqueada sin salida
- **Dónde:** `intentos.py:54-55` (no borra la clave si el error es 5xx o `COMANDA_RECHAZADA`), `api.ts:195-205` (conserva la clave), `ComandaPage.tsx:56` y `:224-247` (bloqueo y verificación).
- **Qué pasa:** cuando el servicio falla, rechaza o responde con error, el intento queda `sin_confirmar` para siempre. «Verificar registro» solo devuelve
  «El servicio aún no confirmó este intento. Revisa las comandas de la mesa antes de tomar otro pedido para esta cuenta», y **Registrar permanece desactivado**,
  aunque el servicio ya se haya recuperado y la mesa no tenga la comanda.
- **Evidencia en vivo (servidor, `servicio-simulado.mjs`):** servicio caído → 502 (transacción 312848); con el servicio ya recuperado, la misma clave → 409 `COMANDA_PENDIENTE`;
  la consulta sigue en `sin_confirmar`. Lo mismo con el servicio que rechaza (312849) y con el error inesperado (312850).
- **Evidencia en pantalla:** tras la falla apareció el aviso «Hay un intento de registro pendiente…»; al pulsar Verificar registro, el mensaje de arriba; se salió con
  «Salir», se volvió a la misma cuenta con el carrito vacío, el aviso seguía, y al agregar un producto **Registrar seguía desactivado**. La clave vive en
  `sessionStorage` (`rt300-intento-comanda:<folio>:<cuenta>`), así que solo se libera cerrando la pestaña.
- **Impacto:** un corte breve del servicio (o un rechazo claro) deja a ese garzón sin poder tomar pedidos en esa cuenta hasta cerrar el navegador.
  Con una cuenta grande, tiene que volver a armar todo.
- **Recomendación:** distinguir «el servicio nunca recibió la comanda» (error antes de enviar, rechazo explícito) de «no sé si la recibió» (tiempo agotado tras enviar);
  liberar la clave en el primer caso, y ofrecer un botón «Descartar intento» con confirmación en el segundo, o resolverlo contra la lista de comandas de la mesa.

### N-02 · Alta · CORREGIDO · Un error interno deja la clave pendiente aunque no se envió nada
- **Dónde:** `intentos.py:54` captura solo `DomainError`; cualquier otra excepción (caída de la base, un fallo de programación) no libera la clave.
- **Evidencia en vivo (`base-apagada-con-clave.mjs`):** con la base apagada el envío dio 500; con la base de vuelta, la consulta devolvió `sin_confirmar` y el reintento con la misma clave,
  409 `COMANDA_PENDIENTE`. La tabla de llamadas del servicio estaba **vacía**: nunca se envió nada.
- **Impacto:** un microcorte de la base, antes de tocar nada, produce el mismo bloqueo que N-01.
- **Recomendación:** liberar la clave ante cualquier excepción ocurrida antes de invocar el servicio (por ejemplo, marcar el momento en que se invoca).

### B-02 · Alta · Reimprimir no pide la clave del autorizador (persiste)
Ver sección 3. Reproducción: `administracion.mjs`. La documentación ya no lo afirma, pero el comportamiento sigue.

### B-03 · Alta · La clave del autorizador se puede adivinar (persiste)
Ver sección 3. Un millón de claves de 6 dígitos producen 1505 valores. Reproducción: `administracion.mjs` (clave `111818` aceptada para `123456`).

### N-03 · Media · CORREGIDO · Con la base caída, solo el login responde 503
- `GET /auth/usuarios`, `/salon/mesas`, `/menu/.../platos` y el envío de comanda siguen devolviendo `500 ERROR_INTERNO`. La corrección está solo en `auth/routes.py`.
- **Evidencia:** `base-apagada.mjs`. **Recomendación:** manejar los fallos de conexión de forma global (manejador de errores).

### N-04 · Media · CORREGIDO · Archivos temporales de pruebas dentro del repositorio
- El commit `30bc82b` incluye **35 archivos** de la carpeta `rt300-backend/.pytest-comandas-rt300/` (bases SQLite, imágenes y un BMP de 2,8 MB, ≈ 3 MB en total). No está en `.gitignore`.
- **Recomendación:** `git rm -r --cached rt300-backend/.pytest-comandas-rt300` y agregar la carpeta a `rt300-backend/.gitignore`.

### N-05 · Media · CORREGIDO · La carpeta de trabajo del frontend no coincide con el último commit
- `git status` muestra **11 archivos del frontend modificados** respecto de `a0260b6`: `calculos.ts`, `formato.ts`, `ExtrasProductoModal.tsx`, `ProductosComanda.tsx`, `ResumenComanda.tsx`, `TarjetaProducto.tsx`,
  `ComandaPage.tsx` y 4 archivos de pruebas. La diferencia es exactamente la inversa de las correcciones (en `ComandaPage.tsx` faltan 80 líneas).
- **Efecto:** `npx tsc -b` falla (`ExtrasProductoModal.test.tsx` espera la propiedad `cuentaPrecio`) y `vitest` da 2 fallos. Cualquier `npm run dev` o imagen de Docker
  construida desde esa carpeta **no tiene** las correcciones de idempotencia, precios, extras ni el aviso al retroceder.
- **Qué se hizo:** no se tocó. Toda la prueba en pantalla usó una copia del commit.
- **Recomendación:** si esas ediciones no son intencionales, `git restore rt300-frontend` (revisar antes con `git diff`).

### B-15 · Media · Filas huérfanas (persiste)
Una falla del servicio deja las filas de `rttmp` guardadas; ahora quedan además atadas a una clave bloqueada (N-01).

### B-04 · Media · Autoaprobación (persiste)
Un garzón puede ser su propio autorizador (`administracion.mjs`).

### N-09 · Media · CORREGIDO · Todo depende de que `/data/app` sea escribible
- **Evidencia (`carpeta-sin-escritura.mjs`):** al quitar la escritura de `/data/app` con el servidor en marcha, **todas** las rutas autenticadas respondieron 500
  (falla `esta_revocado`, `extensions.py:63`) y, con ellas, el envío con o sin clave.
- Al arrancar sin permisos, `revocados` cae a memoria, pero `intentos_comanda.sqlite` no (por código: `intentos.py:26` no maneja `OperationalError`).
- Ya ocurrió en este proyecto (volúmenes a nombre de `root`, 2026-12-04).
- **Recomendación:** comprobar la escritura en el arranque y en `/health`.

### N-10 · Media · CORREGIDO · El bloqueo de login por usuario también cuenta los ingresos correctos
- `auth/routes.py:35`: «10 per 10 minutes» por usuario. Mis propias pruebas de ingreso válido dejaron a `GP1` en 429 (`DEMASIADOS_INTENTOS`) durante los minutos siguientes.
- Un tercero puede bloquear a un garzón escribiendo su usuario 10 veces, y quien cierra y abre sesión muchas veces seguidas también se bloquea.

### F-04 · Media · Textos e insumos sin pantalla (persiste)
### O-01 · Media · `rt-axon-db` con `restart=no` (persiste)
Tras reiniciar Docker la base quedó apagada y toda la API en 500; hubo que encenderla a mano.

## 6. Hallazgos nuevos menores

- **N-06 · Baja · CORREGIDO · Una prueba del commit falla en esta máquina.** `api.test.ts › tras agotar la espera, vuelve a solicitar el resultado con la misma clave` (1 de 157; falla siempre).
  La prueba exige que la primera petición llegue al servidor simulado antes del límite de 250 ms; aquí no llega y solo se registra una clave. Es un fallo del diseño de la prueba, no de la aplicación.
- **N-07 · Baja · CORREGIDO · Sigue habiendo duplicados sin clave.** Un envío sin `Idempotency-Key` (compatibilidad) crea una comanda nueva cada vez (312843 y 312844), y una clave nueva con el mismo contenido también.
  Si se cierra la pestaña a mitad de un envío, la clave se pierde y el reenvío duplica.
- **N-08 · Baja · CORREGIDO · La tabla `intentos` solo crece.** No hay vencimiento ni limpieza; 13 filas tras la prueba. Está en SQLite dentro de `/data/app`, sin copia ni uso compartido entre instancias.
- **N-11 · Informativa · Límite general por IP.** 360 consultas en 12 s: 300 pasaron y 60 recibieron 429 (límite 300 por minuto). Todo el club comparte IP.
- **B-08 · Baja** (productos a Bs 0), **F-05/F-06** (tablets), **F-07** (accesibilidad de la tarjeta), **F-08** (cuenta liquidada) siguen como en la sección 3.

## 7. Lo que funciona bien

- Idempotencia correcta en secuencia, en paralelo y con envíos lentos; la clave no permite leer el intento de otro usuario.
- El servidor ignora los precios del cliente y valida `precio_visto` (con la lista de la cuenta); las listas de precios por cuenta no se guardan en el navegador.
- Una comanda del servicio simulado, caída o rechazada **nunca se envía dos veces** con la misma clave.
- Aislamiento por local, validaciones (31 casos inválidos sin un solo 500), numeración de transacciones atómica y cuerpos mal formados.
- Documentación al día con el contrato actual.
- Backend: 313 pruebas pasan y `ruff` no marca nada. Frontend del commit: 156 de 157 pruebas pasan (la que falla es N-06), `tsc` y `eslint` sin errores.

## 8. Efectos de la auditoría en datos y entorno

- **`rttmp`:** se escribieron 20 transacciones de prueba (312841 a 312860: 17 comandas, 1 reimpresión y 2 eliminaciones simuladas sobre la comanda real 1377854 de HPB01, con servicio simulado, así que
  nada cambió en `rtcoh`). Se borraron las 42 filas. La tabla volvió a **2 463 089 filas** y `rtcoh` a **1 378 101**. El contador `rtsrl` quedó en 312861 (adelantado 20 en esta vuelta; 32 desde la primera).
- Se detuvo y arrancó `rt-axon-db` tres veces; está encendida.
- Se creó y se eliminó el contenedor `rt300-auditoria`, su volumen, la copia temporal del commit y el servidor Vite (puertos 5001 y 5174 libres).
- No se cambió código de la aplicación ni se hizo commit. Se agregaron los scripts y este informe en `docs/`.

## 9. Recomendaciones, por prioridad

1. **N-01 y N-02:** liberar la clave cuando se sabe que no se envió nada y dar una forma de descartar el intento. Es lo que más puede afectar a un servicio con interrupciones breves.
2. **N-05:** decidir qué hacer con los 11 archivos del frontend distintos del commit antes de volver a construir o desplegar.
3. **B-02, B-03, B-04:** clave obligatoria al reimprimir, hash fuerte con bloqueo por usuario autorizador, autorizador distinto del solicitante y con rol.
4. **N-03 y N-09:** errores de conexión y de carpeta de datos a 503 de forma global, y comprobación al arrancar.
5. **N-04:** sacar los archivos temporales del repositorio y agregarlos a `.gitignore`.
6. **O-01:** `restart: unless-stopped` en la base.
7. Resto: B-08 (confirmar precios en 0), B-15 (limpieza de filas huérfanas), F-04 a F-08, N-06 a N-08, N-10.

## 10. Limitaciones

- El servicio SOAP real no se probó (no es alcanzable desde esta PC); todo el tramo del servicio fue simulado.
- No hay extras definidos en la base: la ruta de extras se probó solo por tests.
- No hay clientes con lista de precios distinta de 0 ni precios en dólares: esa parte del cálculo se verificó por código y tests.
- La prueba del bloqueo de N-01 en pantalla se hizo con un navegador y la pestaña abierta; con `sessionStorage` por pestaña, otra pestaña o un navegador nuevo parte sin clave.
