# Registro de cambios — RT-300 nuevo sistema

Qué se construyó, qué cambió respecto al sistema antiguo (`RT-300WEB`, PHP) y qué falta. Está agrupado por área; cada sección
indica la fecha. Las fechas son de 2026.

Documentos relacionados: [00 arquitectura](00-arquitectura-general.md) · [01 backend](01-backend-flask.md) ·
[03 puesta en marcha](03-puesta-en-marcha.md) · [04 pruebas locales](04-pruebas-locales.md) · [06 auditoría de comandas](06-auditoria-comandas.md) · [07 auditoría profunda](07-auditoria-profunda-comandas.md) · [08 auditoría final](08-auditoria-final-comandas.md) · [README del backend](../rt300-backend/README.md) ·
[README del login (front)](../rt300-frontend/src/features/auth/README.md)

## 2026-12-10 — Productos y categorías en tablets e iPads

- **Productos:** entre 768 y 1023 px (iPad vertical) las tarjetas pasan a formato vertical (foto arriba, nombre, precio y botón abajo) en dos columnas; antes era una sola columna con mucho espacio vacío. De 1024 a 1279 px (iPad horizontal) hay dos columnas con tarjeta horizontal (`minmax(15rem, 1fr)`); desde 1280 px sigue igual.
- **Buscador:** en tablet vertical ocupa todo el ancho y los botones Categorías y Subcategoría van debajo (antes el texto se cortaba).
- **Categorías:** siguen en dos columnas legibles (tres partían palabras como «ENERGIZANTE S»); en tablet vertical las tarjetas son algo más bajas.
- **Contador de cantidad:** en tablet vertical, al agregar un producto el contador (−, cantidad, +) ya no se sale de la tarjeta; si no cabe junto al precio, baja a su propia línea. Medido con 10 unidades a 390, 768, 834, 975×440, 1024 y 1180 px.
- **Resumen de la comanda:** los botones Nota, Extras y Centro van en una sola fila de tres botones iguales junto al de eliminar (antes Centro bajaba a otra línea y quedaba desalineado). Corregido también un espacio faltante en la clase del botón de eliminar (`ResumenComanda.tsx`). Medido a 768, 834, 975×440, 1024, 1180 y 1366 px.
- **Fotos en modo oscuro:** el recuadro de la foto del producto ya no lleva marco ni fondo blanco en modo oscuro (fondo translúcido y sin relleno); en modo claro queda igual. Si una foto trae el blanco incrustado en la propia imagen, ese blanco sigue viéndose.
- **Imágenes nuevas en pedidos:** la lista de productos se guardaba 5 minutos en el navegador y no se volvía a pedir, así que una imagen subida desde otro equipo no aparecía hasta cerrar sesión. Ahora dura 15 segundos y se vuelve a pedir al regresar a la pestaña (`hooks.ts`, `usePlatos`). En el mismo navegador el cambio ya se veía al instante. El servidor siempre respondió con el dato nuevo (`Cache-Control: no-store`).
- **Panel de la mesa:** el recuadro con Comensales y Mozo subió a la cabecera, justo debajo de las etiquetas Ocupada y Comanda, y ya no queda separado más abajo (`CabeceraMesa.tsx`, `ResumenMesa.tsx`). Solo aparece en mesas con comanda abierta.
- **Habilitar mesa en la fila de filtros:** el botón se movió al extremo derecho de la fila de Todos / Libre / Ocupada / Selección (se eliminó el del panel de la mesa) y actúa sobre la mesa seleccionada (activo solo si está ocupada, con confirmación). El chip Selección ahora muestra solo el número de la mesa (por ejemplo `(02)` en lugar de `(HPB02)`) (`PlanoMesas.tsx`).
- **Pestañas Cta en el panel de la mesa:** las pestañas Cta 1, Cta 2… pasaron debajo de la fila de Nueva comanda y Total. El título "Cuenta N" con "Ver más cuentas" se queda arriba (`ResumenMesa.tsx`).
- **Nueva comanda y Total en teléfonos angostos:** en teléfonos (menos de 640 px) el botón y la barra de total reducen relleno y tamaño del monto (más aún bajo 380 px), para que "Bs 0,00" no se corte (`ResumenMesa.tsx`).
- **Habilitar mesa en teléfonos:** en pantallas verticales la mesa se mostraba en una hoja inferior y al cerrarla se perdía la selección, por lo que "Habilitar mesa" quedaba siempre deshabilitado. Ahora cerrar la hoja conserva la mesa seleccionada; volver a tocarla reabre la hoja (`PedidosPage.tsx`, `store.ts`).
- **Pulsación larga en la vista de tarjetas:** mantener presionada una mesa la selecciona sin abrir el detalle, para poder usar "Habilitar mesa" directamente; el toque corto sigue abriendo el detalle (`MesaTarjeta.tsx`, `PlanoMesas.tsx`, `store.ts`).
- **Habilitar mesa según el ancho disponible:** en pantallas anchas va al extremo derecho de la fila de filtros; en tablets e iPads en horizontal, cuando la lista queda angosta por el panel lateral, se detecta solo y pasa a la fila de Tarjetas/Plano, alineado en la misma columna que el chip Selección de la fila de abajo, para no tener que desplazar la fila (`PlanoMesas.tsx`).
- **Botones Imprimir / Vista impresa / Datos / Comandas más pequeños** en dispositivos verticales de menos de 1024 px (`ResumenMesa.tsx`).
- **Encabezado alineado con el contenido:** el logo y el nombre del club quedaban más a la derecha porque el contenido del encabezado se limitaba a 1152 px (`max-w-6xl`) mientras las pantallas de pedidos usan hasta 1440 px. Ahora el encabezado de las pantallas de pedidos usa el mismo ancho que su contenido; el administrador sigue con 1152 px (`EncabezadoApp.tsx`, `AppLayout.tsx`).
- **Fotos de producto del mismo tamaño:** el recuadro de la foto es fijo (96 px en las tarjetas horizontales; 128 px de alto y todo el ancho en iPad vertical), con la imagen completa dentro (`object-contain`). Antes la foto ocupaba el alto de la tarjeta y una imagen muy alta estiraba la tarjeta y descuadraba las demás (`TarjetaProducto.tsx`). Probado con una imagen de 200×1200.
- **Cuenta y Ver más cuentas:** el título «Cuenta N · nombre» subió encima de las pestañas de cuentas y «Ver más cuentas» quedó en esa misma fila, a la derecha (`ResumenMesa.tsx`). Si el nombre es largo se corta con puntos suspensivos.
- **Botón Nueva comanda:** quedó en la misma fila que el total, a su izquierda y fuera de la barra azul, sin ícono. La barra dice solo «Total» para que ambos quepan; en tablet vertical se compactan el botón y el monto (`ResumenMesa.tsx`). Libera una fila completa del panel de la mesa.
- Archivos: `TarjetaProducto.tsx`, `ProductosComanda.tsx` y `CategoriasComanda.tsx`. Medido a 768×1024, 834×1112, 1024×768 y 1180×820, sin desplazamiento de página.

## 2026-12-10 — Corrección de los hallazgos restantes y auditoría final

- **Backend:** reimprimir exige la clave del autorizador (B-02); el autorizador debe ser otra persona (B-04) y se bloquea tras 5 claves incorrectas en 15 minutos (B-03, mitigación: el hash heredado sigue siendo débil); un rechazo del servicio borra las filas de `rttmp` de esa transacción (B-15).
- **Frontend:** la clave del autorizador es obligatoria también al reimprimir; una cuenta liquidada ya no abre la pantalla de comanda (F-08); sin desplazamiento de página en tablet vertical (F-06), más alto útil en apaisado bajo (F-05) y cabecera sin encimarse a 768 px (A-01).
- **Operación:** `rt-axon-db` con `restart: unless-stopped` (O-01).
- Decisiones de negocio pendientes: B-08 (productos a Bs 0), F-04 (textos e insumos en pantalla), B-04 (rol de supervisor).
- Informe de la tercera auditoría, con las pruebas en vivo: [08](08-auditoria-final-comandas.md).

## 2026-12-10 — Corrección de los hallazgos N-01 a N-10

- **Backend:** la clave de idempotencia queda pendiente solo ante un fallo del servicio posterior a la invocación; rechazos y errores previos la liberan (N-01, N-02). Nuevo `POST …/comandas/intento/descartar`. `Idempotency-Key` obligatoria (N-07). Los intentos guardan fecha y se eliminan a los 7 días (N-08). Errores globales `503` para la base y el almacén local, y `datos` en `/health` (N-03, N-09). El límite de login por usuario cuenta solo los fallos (N-10).
- **Frontend:** botón **Descartar intento**, borrado de la clave local ante fallos definitivos y mensajes de los códigos nuevos (N-01, N-03); los 11 archivos desfasados se igualaron al commit y se estabilizó una prueba (N-05, N-06).
- **Repositorio:** carpeta `rt300-backend/.pytest-comandas-rt300/` eliminada del disco y agregada a `.gitignore` (N-04).
- Detalle y verificación en [07](07-auditoria-profunda-comandas.md#seguimiento-de-las-correcciones-2026-12-10).

## 2026-12-10 — Auditoría profunda del proceso de comanda (segunda vuelta)

- Informe en [07-auditoria-profunda-comandas.md](07-auditoria-profunda-comandas.md): 13 de los 28 hallazgos anteriores quedaron corregidos o reemplazados, 15 siguen abiertos y hay 11 nuevos (26 abiertos; 4 altos).
- Los altos abiertos son: reimprimir sin clave (B-02), clave del autorizador adivinable (B-03), cuenta bloqueada para siempre tras una falla del servicio (N-01) y clave de envío pendiente tras un error interno (N-02).
- La carpeta `rt300-frontend` de la copia local tenía 11 archivos distintos del commit (N-05); no se tocaron.
- Se escribieron y borraron 20 transacciones de prueba en `rttmp`; el contador `rtsrl` quedó adelantado.

## 2026-12-10 — Auditoría del proceso de comanda

- Informe completo en [06-auditoria-comandas.md](06-auditoria-comandas.md), con 28 hallazgos (5 altos), pruebas repetibles en [`auditoria-comandas/`](auditoria-comandas/) y la lista de lo que falta verificar.
- No se cambió código de la aplicación. Se registraron comandas de prueba en `rttmp` (transacciones 312829 a 312840) contra el servicio simulado y se borraron todas; el contador `rtsrl` quedó adelantado en 12.
- Los altos son: reintentar una transacción ajena (B-01), reimprimir sin clave (B-02), clave del autorizador con colisiones (B-03), envío sin idempotencia (B-05) y tiempo de espera del cliente de 20 s frente a 30 s del servicio (F-01).

## 2026-12-04 — Ver, reemplazar y eliminar imágenes de productos (backend)

- Nuevos `PUT /api/v1/menu/platos/{cart}/imagen` y `POST /api/v1/menu/platos/{cart}/imagen/eliminar`, solo administrador, límite 60/hora.
- El reemplazo usa un nombre por contenido (`<código>-<huella>.jpg`, cabe en `rtalbnimg` varchar 40) para que ningún navegador muestre la imagen anterior.
- Eliminar deja `rtalbnimg` vacía; el archivo subido solo se borra si ningún otro producto lo usa.
- `GET /menu/secciones/{s}/{ss}/platos` ya no se guarda en el navegador para el administrador: tras subir una imagen seguía viendo la lista vieja hasta 5 minutos y un segundo intento daba `409`.
- Si `/data/subidas` o `/data/app` quedan a nombre de `root` (imagen de Docker anterior al volumen): `docker exec -u root rt300-backend-1 chown -R app:app /data/subidas /data/app`.

## 2026-11-20 — Credencial SOAP por sesión

- El login conserva temporalmente en RAM la contraseña ya validada del garzón y le asigna un identificador aleatorio de sesión.
- La contraseña no se escribe en BD, `.env`, JWT, cookies, respuestas ni logs; el gateway SOAP la obtiene por el identificador interno.
- Al cerrar sesión o expirar la credencial se elimina. Tras reiniciar el backend se exige iniciar sesión nuevamente.
- `GATEWAY_PASSWORD` queda como compatibilidad opcional para servicios que usen una credencial técnica común; vacío usa la clave de cada sesión.
- Las tarjetas de productos ahora conservan el campo `imagen` de la API y cargan la miniatura desde el endpoint seguro del backend.

## 2026-11-16 — Instalación nativa en Windows Server

- Se agregó un punto de entrada compilable con Nuitka que carga la configuración externa desde `C:\ProgramData\RT300\config.env`.
- El backend puede servir el build React y la API bajo el mismo puerto, sin fijar una IP durante la compilación.
- Se agregó un instalador Inno Setup, servicio automático WinSW y asistente gráfico para SQL Server, SOAP, puerto e imágenes.
- El asistente genera secretos aleatorios, valida SQL/SOAP, restringe ACL y abre el Firewall solo para redes Dominio/Privada.
- Se endureció la cadena ODBC para soportar contraseñas con `;` y `}` sin alterar sus parámetros.
- El servidor de destino no requiere Docker, Python, Node.js ni componentes Linux.

## 2026-11-17 — Despliegue Docker con base local externa

- Se agregó `docker-compose.local-db.yml`: ejecuta backend y frontend en Docker, sin contenedor SQL ni restauración de backup.
- El backend se conecta al SQL Server de la laptop mediante `host.docker.internal`.
- Se agregó una imagen de producción del frontend, configuración de ejemplo y guía completa de traslado/operación.
- El despliegue reutiliza el login SQL existente y no crea usuarios ni modifica la base. El uso de un login administrativo exige aceptación explícita en la configuración.

## Lo que NO cambió

- **El esquema de la base `tbpos_new`:** no se creó, alteró ni borró ninguna tabla, columna ni índice. El backend usa las mismas tablas legacy
  (`rtmsa`, `rtfol`, `rtfoc`, `rtcoh`, `rtcda`, `rttmp`, `adusr`, `rturt`…).
- **El flujo de negocio:** login → mesas → ocupar mesa → comanda (menú, extras, insumos, textos) → guardar → estado de cuenta →
  eliminar / reimprimir. Guardar sigue siendo: número de transacción → filas en `rttmp` → commit → llamada al servicio de comandas.
- **El contrato con el servicio de comandas:** las mismas 4 operaciones SOAP (`alta_comanda_rt300`, `eliminar_comanda_rt300`,
  `Reimprimir_comanda_rt300`, `stdo_cuenta_rt303`) con los mismos parámetros.
- **Las claves de los usuarios:** se siguen verificando con el algoritmo heredado `clave_calcular`, así que todos entran con la clave de siempre.

---

## 2026-11-13 · Mejora de seguridad, velocidad y calidad + pruebas *(sin commit al escribir esto)*

Sin cambios de esquema de BD ni de flujo de negocio. Guía para probar: [04-pruebas-locales.md](04-pruebas-locales.md).

### Seguridad
- Cabeceras HTTP seguras en todas las respuestas; `Cache-Control: no-store` salvo el menú.
- Límite de intentos de login **por usuario** (10 / 10 min) además del de IP; `ProxyFix` configurable (`PROXY_HOPS`) para que la IP no se falsifique.
- En producción el arranque falla si quedan claves o usuario de BD de desarrollo, o CORS vacío/`*`.
- Datos mínimos en las respuestas (`/salon/parametros`, detalle de mesa y modificación, todos con modelos de salida tipados).
- `X-Request-Id` entrante validado; imágenes sirven aunque la caché no sea escribible.
- **Tokens revocados en un archivo SQLite** por defecto (`REVOCADOS_DB`, en Docker volumen `appdata`): sobreviven a reinicios sin depender de Docker ni de ningún servicio. Verificado: login → logout → reinicio del backend → el token sigue dando 401. Si el archivo no se puede escribir, cae a memoria con un aviso en el log.
- **Redis es opcional** (solo para varias máquinas): `docker compose --profile redis up -d` y `REDIS_URL` en `.env`. Los contadores de intentos de login siguen en memoria salvo que uses Redis (se reinician con el servidor; aceptable con un solo servidor).
- **Auditoría de dependencias** (2026-11-13): `pip-audit` sin vulnerabilidades; `npm audit --omit=dev` (lo que llega al navegador) sin vulnerabilidades. `npm audit` completo marca 19 en herramientas de desarrollo (eslint, workbox, javascript-obfuscator); no se publican. No se aplicó `audit fix --force` por riesgo de romper el build.
- **HTTPS** opcional con Caddy (`--profile https`, `docker/proxy/Caddyfile`); verificado en `https://127.0.0.1:8443` con HSTS y las cabeceras de seguridad. Ver [03 §7.1](03-puesta-en-marcha.md).
- Contenedor del backend sin privilegios (`app`) con `HEALTHCHECK`; puertos solo en `127.0.0.1`.

### Velocidad (medido en local)
- Platos con precios: ~600 ms → ~40 ms (consulta con el índice `inpva`); con caché TTL del menú ~9 ms.
- gzip en JSON ≥ 1 KB; `Cache-Control` público de 5 min en el menú.
- El front usa `127.0.0.1` en vez de `localhost` (en Windows `localhost` sumaba ~200 ms por petición). Rutas del front ya cargan por partes (lazy).

### Calidad
- Caché como decorador (`MenuRepoConCache`), `core/cache.py`, `core/compresion.py`, `core/seguridad_http.py`: cada una con una sola responsabilidad.
- `ruff` configurado (`pyproject.toml`) y sin hallazgos.
- Variables nuevas: `MENU_CACHE_SECONDS`, `PROXY_HOPS`, `RATE_LIMIT_DEFAULT` (en `.env.example` y `docker-compose.yml`).

### Pruebas
| Dónde | Cantidad | Cómo |
|---|---|---|
| Backend unitarias | 158 | `docker compose exec backend python -m pytest tests/unit -q` |
| Backend integración (solo lectura) | 11 | `RT300_INTEGRATION=1 ... pytest tests/integration` |
| Front (Vitest + Testing Library + msw) | 81 | `npm test` |

Front: mapeos, cálculos, contrato con el backend (respuestas reales anonimizadas en `src/test/fixtures`), cliente HTTP (renovación de sesión, 401 concurrentes, logout) y componentes (ocupar mesa y enviar comanda solo mandan lo permitido).

### Área de administración (front)
- Nuevo `/admin` con **sidebar** (cajón en móvil), protegido por rol `admin`; el módulo Administración solo aparece a ese rol. `/mesas` redirige a `/admin`.
- 4 secciones de solo lectura con endpoints ya existentes: Panel, Mesas en servicio, Menú, Clientes. 4 entradas bloqueadas: Liberar mesa, Comandas, Usuarios y roles, Reportes. Detalle: [`features/admin/README.md`](../rt300-frontend/src/features/admin/README.md).
- **Recarga de página sin 401:** el token de acceso vive solo en memoria, así que al recargar las primeras consultas salían sin token, recibían 401 y recién ahí renovaban (ruido en la consola y una petición de más). Ahora `lib/http.ts` renueva *antes* de enviar si hay token de renovación pero no de acceso, con una sola renovación compartida entre consultas simultáneas. Pruebas en `lib/http.test.ts`.
- `tiempoCorto` muestra días (`2d 4h`) cuando pasa de 24 h. Front: 76 pruebas.

### Sesión con cookie HttpOnly y CSP del front
- **El token de renovación salió de JavaScript:** ahora viaja en la cookie `rt300_rt` (`HttpOnly; SameSite=Strict; Path=/api/v1/auth`, `Secure` fuera de desarrollo). `sessionStorage` ya no guarda ningún token. Verificado en el navegador: `document.cookie` vacío, recarga → `refresh` 200 por cookie, logout → `refresh` 401.
- **CSRF:** `/auth/refresh` y `/auth/logout` exigen `X-Requested-With: rt300` (403 `CSRF` sin ella); CORS con credenciales solo para `CORS_ORIGINS`; logout nunca falla por un token vencido y revoca acceso y renovación.
- **Contrato:** el login ya no devuelve `refresh_token`; logout sin cuerpo. La colección de Bruno se actualizó (Refresh sin auth y con la cabecera).
- **CSP y cabeceras del front** en `docker/proxy/Caddyfile.prod` (perfil `produccion`, puerto 8444): `script-src 'self'` sin inline, etc. Verificada en el navegador sin violaciones. El script del tema pasó a `public/tema-inicial.js`. Ver [03 §7.2](03-puesta-en-marcha.md).
- Pruebas: backend 158 unitarias; front 79.
- **Limitación de la prueba:** el service worker del PWA no se pudo comprobar en el navegador integrado (no registra service workers, con o sin CSP); la CSP lo permite (`worker-src 'self'`). La prueba de la CSP se hizo por HTTP local con la misma política (sin `upgrade-insecure-requests`), porque el navegador integrado no confía en el certificado local de Caddy.

### Corrección: cuentas no pueden superar a comensales
- Yo había quitado esta regla creyendo que el sistema antiguo no la tenía. **Sí la tiene** (`PHJ/RT300a.js`, validación al ocupar y al modificar la mesa; solo en el navegador, el PHP no la comprobaba). Se restauró y ahora además la exige el servidor: `422 CUENTAS_MAYOR_COMENSALES` al ocupar y al modificar (y `COMENSALES_INVALIDOS` si hay menos de 1 comensal), después de comprobar el acceso al local.
- **Auditoría completa de restricciones** del sistema antiguo (tabla en [`features/pedidos/README.md`](../rt300-frontend/src/features/pedidos/README.md)): todas se cumplen en el servidor; la única que faltaba además de esta era el diálogo "Confirma: Guardar Comanda?", ya agregado en el front ("¿Enviar la comanda?").
- Front: el contador de cuentas no pasa del número de comensales, los comensales no bajan del número de cuentas, y "agregar cuenta" avisa si ya hay tantas cuentas como comensales. Pruebas nuevas: 4 en el backend y 1 en el front.

### Corrección: lista pública de usuarios del acceso rápido
- `GET /auth/usuarios` devolvía **89** usuarios; el `index.php` antiguo solo listaba **34**: habilitado (`adusrmrcb = 0`), con clave y marcado en `rturt.rturtmtab = 1`. Se había perdido el filtro `rturtmtab` al migrar. Restaurado; prueba de integración que compara con la consulta original.
- Sigue siendo una ruta pública, igual que en el sistema antiguo (devuelve solo `usuario` y `nombre`, con límite de 30/min). Reducirla más (por red del club o quitando el acceso rápido) es una decisión pendiente.

### Auditoría de filtros y reglas del sistema antiguo (2026-11-13)
Se comparó, consulta por consulta, el SQL del PHP (`index.php`, `RT300a/b/c/303.php`) con los repositorios nuevos. **Coinciden**: login (todas las comprobaciones), mesas y áreas (`stat = 1`, `mrcb = 0`), cuentas (`mrcb = 0`), comandas vigentes (`esco = 1`, `mrcb = 0`), menú (secciones, subsecciones, platos con la unión de `rtacp` y `rtalbmprd = 'N'`, extras, textos), clientes, estado de cuenta y las comprobaciones de guardar comanda. Se encontraron y corrigieron:
- **Lista del acceso rápido** (filtro `rturtmtab = 1`): ver sección anterior.
- **Eliminar y reimprimir comandas:** el sistema antiguo dejaba elegir solo comandas vigentes del folio y un motivo de la tabla, y el servicio de comandas lo volvía a comprobar. Aquí no se comprobaba nada antes de escribir: se podía mandar el número de una comanda ajena al folio. Ahora el servidor exige que los productos sean de comandas vigentes del folio (`ITEMS_NO_VIGENTES`), que el motivo exista (`MOTIVO_INVALIDO`) y que la mesa sea la del folio (`MESA_NO_COINCIDE`), antes de registrar nada.
- **Imprimir cuenta:** solo se imprime una cuenta abierta (`CUENTA_NO_ABIERTA`), como en la lista del PHP; antes bastaba con que el folio estuviera abierto.
- Pruebas: 158 unitarias en el backend.

Diferencias a propósito (más estrictas o distintas, no se perdió nada): la cantidad por producto se limita a 99; el login da un mismo mensaje para clave faltante, usuario inexistente o clave errónea; la sesión es un token de 15 min renovable por 1 día (el PHP usaba una sesión de 24 h con renovación por uso).

### Verificación en vivo de las restricciones (2026-11-13)
Además de comparar el código, se probó cada regla contra la BD de Docker con `rt300-backend/scripts/verificar_restricciones.py` (25 comprobaciones: ocupar y modificar con cuentas > comensales, mesa ocupada, cuenta o comanda inexistente, producto inexistente, cantidad 0, eliminar con productos ajenos o clave mala, imprimir cuenta no abierta, habilitar, lista de acceso rápido y login). Todas se cumplen. Hallazgos:
- **Cliente inexistente en una cuenta:** el PHP no lo comprobaba al guardar (solo al buscar por código); ahora el servidor lo exige (`CLIENTE_NO_EXISTE`) para que una cuenta no quede apuntando a un cliente que no existe.
- **Habilitar una mesa ya libre** no se rechaza: igual que el PHP, que solo la deja libre.
- **Límites del front que no eran del original:** los comensales se limitaban a `capacidad + 4` y las cuentas a 20 al ocupar (50 al modificar). El original no tenía tope; ahora el front usa los topes técnicos del servidor (999 comensales, 50 cuentas) en ambas pantallas.

### Segunda revisión del proyecto original (2026-11-13)
Se leyeron además `README.md`, `web.config`, `inc/config.php`, `require/*` y las reglas del lado del navegador (`RT300a/c.js`, `index.js`). Hallazgos:
- **Mesero asignable solo con caja:** en `RT300a.js` la lista de meseros solo se habilita si el usuario tiene `adusrcaja`; los demás atienden con su propio mesero (el PHP no lo comprobaba). Aquí el cuerpo de ocupar/modificar aceptaba cualquier `cven` sin validar. Ahora el servidor exige caja para asignar otro mesero (`403 SIN_PERMISO_MESERO`) y que el mesero exista en la agenda (`MESERO_NO_EXISTE`). La caja viaja en la sesión (`Usuario.caja`).
- **Registradora (`nreg`) del login:** el original usa la caja que el usuario tiene en uso (`vtcre`) o la de `rturt`, y solo vale si existe en el local del usuario; si no, 0. Aquí se tomaba `rturtnreg` sin validar. Ahora se resuelve igual. En la copia local da 0 en ambos casos (todos tienen `rturtnreg = 0`), así que no cambia el resultado hoy.
- Sin cambios necesarios: la sesión (24 h por inactividad en el PHP; 15 min + renovación aquí), `web.config` (solo asocia PHP), `config.php`, `frm.php` (despacha por nombre de función, sin reglas de negocio).
- Funciones del original **aún sin construir** (no son restricciones perdidas, están en pendientes): editar insumos de un plato (solo los modificables; un insumo alternativo debe dejar al menos uno), extras del plato, textos de comanda, elegir el centro de producción alterno y que el refresco de mesas use `rtctl.rtctltaem`.
- Pruebas: 158 unitarias, 25 comprobaciones en vivo.

### Comanda completa en el backend (2026-11-13)
- `POST /folios/{f}/cuentas/{c}/comandas` ahora acepta, por plato: `extras`, `textos`, `insumos` (quitar o reemplazar por un alternativo) y `ccpd` (centro alterno); y `textos` de la comanda. Todo se valida contra el catálogo y el servidor genera las filas de `rttmp` (módulos `armar.py`, `insumos.py`, `ajustes.py`). Errores: `EXTRA_INVALIDO`, `TEXTO_INVALIDO`, `CENTRO_INVALIDO`, `ALTERNATIVO_INVALIDO`, `INSUMO_NO_ES_DEL_PLATO`, `INSUMO_REPETIDO`.
- Se **eliminó `POST /comandas`** (el cliente armaba la comanda con sus propios precios, el mismo hueco del sistema antiguo).
- Verificado en vivo contra la BD de Docker: las filas coinciden con el formato de las reales (quitado, alternativo con origen, componentes en 0, textos). Los **extras** solo tienen pruebas unitarias (la tabla `rtext` está vacía en la copia).
- Pendiente: quitar componentes sueltos; `reintentar` no comprueba que el `ntmp` sea del folio; front sin pantallas para estas opciones.
- Pruebas: 178 unitarias.

### Revisión de los cambios del equipo (2026-11-16)
- Commit `11b666c` (MABO262001, "cambios diseños"): rediseño de mesas, cuentas, modales y cargador; nueva pantalla **Editar cuenta** (`EditarCuentaModal`) con búsqueda de cliente por código o NIT / CI.
- Al unir con `main` quedaron conflictos sin resolver que rompían `tsc` y una prueba: `MAXIMO_COMENSALES` duplicado y un import sin usar en `FormularioOcupar`, y `Modal` con la propiedad `elevado` (mía) contra `capa` (del equipo). Se adoptó `capa` (por defecto `z-[80]`) y se quitó `elevado`. El equipo dejó que los comensales bajen arrastrando las cuentas (en vez de bloquearse): cumple la regla y se ajustó la prueba.
- **Conexión con el back:** el modal ya usaba la API real, pero decía que la búsqueda por NIT / CI "aún no está disponible en el servidor". Nuevo `GET /clientes?documento=…` (NIT o CI exacto, 3 a 15 dígitos, `422 DOCUMENTO_INVALIDO` si no). El modal busca primero por código y, si no existe o tiene más de 9 dígitos, por documento.
- Verificación: backend 185 unitarias + 13 de integración; front 85 pruebas, `tsc`, `eslint` y build.

### Eliminar cuentas de un folio (pedido del front, 2026-11-16)
- `DELETE /api/v1/folios/{nfol}/cuentas/{ncta}` (la mesa en el cuerpo, como el PUT, o en `?mesa=`) y `POST /api/v1/folios/{nfol}/cuentas/eliminar` con `{ "mesa", "cuentas": [...] }`. Responden `{ eliminadas, quedan }`. Con JWT y acceso por local.
- **Todo o nada** en una transacción: si una no se puede, no se elimina ninguna y el error trae el número de la cuenta que falló (`error.ncta`). Reglas: mesa ocupada, habilitada y del folio; la cuenta debe existir, no estar liquidada (`CUENTA_LIQUIDADA`), sin notas de venta (`CUENTA_CON_NOTA`) y sin comandas, vigentes o anuladas (`CUENTA_CON_COMANDAS`); al folio le debe quedar al menos una (`DEBE_QUEDAR_UNA_CUENTA`). Lista con repetidos o números inválidos: `422 CUENTAS_INVALIDAS`. No se toca la cantidad de comensales.
- **Consecuencia en la numeración:** ya puede haber huecos (1, 3, 7). `PATCH /salon/folios/{nfol}` ahora agrega cuentas desde el último número (antes contaba y habría repetido números) y reduce quitando las últimas. Los errores de dominio pueden llevar un `detalle` extra en el JSON.
- Pruebas: 205 unitarias; 35 comprobaciones en vivo (10 nuevas de este tema). Bruno actualizado.

### Nombres con letras erróneas (Ñ y acentos), 2026-11-16
- **Causa:** la base mezcla codificaciones. El mapa previo (`scripts/auditar_codificacion.py`, solo lectura, recorre 13 columnas de texto y cuenta sus caracteres) mostró **tres** formas de guardar la ñ: Windows-1252 (Ñ = 0xD1, la correcta), IBM850 (ñ = 0xA4, Ñ = 0xA5, é = 0x82; la que escribía el PHP antiguo) y la ñ guardada como `±`. Afecta a clientes (`gbage`: 115 de 339 nombres con acentos, `rtfoc`, `rtcfr`), locales (`vtloc`: 6 de 6) y algún producto. Salían `A¤EZ`, `CABA¥A`, `JOS‚`, `PE±A`.
- **Arreglo:** `core/text.reparar_codificacion` aplica ese mapa en la lectura central de la base (`core/sql._clean`): IBM850 cuando hay `¤ ¥ ‚` sin otras letras acentuadas, y `±` entre letras = ñ. Respeta mayúsculas (`AÑEZ`, no `AñEZ`) y no toca `º`, `¡`, `£`, `±` sueltos ni textos ya correctos. Tras el arreglo, `gbage` y `vtloc` quedan con 0 valores dudosos.
- **Búsqueda:** buscar `AÑEZ` o `NUÑEZ` encuentra los nombres guardados de cualquiera de las tres formas.
- **Límite:** un texto en IBM850 con solo á, í, ó o ú (sin ñ, Ñ ni é) no se distingue con seguridad y sigue mal; no hay ninguno en la copia local. Para revisarlo en otra base: `docker compose exec -T -e PYTHONPATH=/app -e PYTHONIOENCODING=utf-8 backend python scripts/auditar_codificacion.py`. La base no se modificó. Pruebas: 229 unitarias.

### Renumerar cuentas al eliminar (pedido del front, 2026-11-16)
- **Renumeración automática:** tras `DELETE /folios/{nfol}/cuentas/{ncta}` o `POST /folios/{nfol}/cuentas/eliminar`, las cuentas que quedan se renumeran 1..N en la misma transacción (regla pura en `domain/cuentas.py`).
- **Qué se puede mover:** solo cuentas vacías (sin comandas —vigentes o anuladas—, sin notas de venta y no liquidadas): el número de cuenta también está en `rtcoh`, y no se cambia en cuentas con historial. Las que no se pueden mover conservan su número y las vacías llenan los huecos libres más bajos; si las fijas dejan huecos, `consecutivas` viene en `false`.
- **Folios que ya tienen huecos:** `POST /folios/{nfol}/cuentas/compactar` con `{ "mesa" }` (mismas validaciones). Decisión del backend: no se compacta solo al modificar la mesa, para no cambiar números por debajo de una pantalla abierta; el front lo llama una vez por folio con saltos.
- **Respuesta** (eliminar y compactar): `{ eliminadas, quedan, renumeradas: [{antes, despues}], consecutivas, cuentas: [{ncta, nombre, liquidada}] }`, ya con la numeración nueva.
- **Agregar cuentas** (`PATCH /salon/folios/{nfol}`): la nueva es la última + 1 (sigue funcionando aunque queden huecos por cuentas fijas).
- Probado en vivo con un folio con huecos reales (1, 4, 5, 7, 8 → 1..5). Pruebas: 244 unitarias; 38 comprobaciones en vivo.

### Revisión del front de 2026-11-18 e impresión
- **Qué trajo el equipo:** nueva pantalla de comanda (`ComandaPage`: extras, nota por producto, centro de producción), comandas de la mesa con reimprimir y eliminar (con autorizador), renumeración de cuentas, listado de clientes. Todo usa la API real: contratos de `extras`, `centros-produccion`, `comandas`, `eliminar`, `reimprimir`, `compactar` y `eliminar cuentas` coinciden con el backend. `tsc`, `eslint`, 121 pruebas y build en verde.
- **Todavía sin pantalla en el front (el backend ya lo acepta):** textos predefinidos del producto y de la comanda, y quitar o reemplazar insumos de un plato.
- **Impresión:** el backend ya manda a imprimir cuenta, comanda (reimprimir) y estado de cuenta por el servicio SOAP del club (`GATEWAY_MODE=soap`), pero ese servicio (192.168.0.2) solo se alcanza desde la red del club y **no se pudo probar**. Con `GATEWAY_MODE=fake` (el modo de desarrollo) no sale nada aunque la pantalla diga "enviada".
  - `GET /health` ahora informa `impresion: "simulada" | "real"`; el front avisa "modo de prueba: no se imprimió" en vez de confirmar una impresión falsa.
  - **Vista impresa** (nuevo): ticket de 80 mm del estado de cuenta, armado con los datos reales de la cuenta, que se imprime con la impresora que elija el navegador (`window.print`). Sirve hoy, sin el servicio SOAP; es informativo, no una factura.
- Pruebas: backend 247 unitarias; front 123.

### Comanda: tarjetas, subcategorías y aviso al registrar (2026-11-19)
- **Categorías:** todas las tarjetas del mismo tamaño (grilla de filas iguales), con el nombre legible (`GASEOSAS, AGUAS Y ENERGIZANTES`; antes se cortaba a mitad de palabra) y siempre una línea de detalle (`N subcategorías` o `Todos los productos`).
- **Volver:** un solo control, `‹ Categorías`; se quitó el segundo ("Cambiar de categoría"). La flecha de arriba sigue llevando a la mesa.
- **Subcategorías:** se reemplazó la fila de botones con scroll por un selector `Subcategoría ▾` junto al buscador, que abre la lista completa (con buscador cuando hay muchas). El filtro activo se ve como "Mostrando solo X · Quitar filtro".
- **"Guardé la comanda y no pasó nada":** con el servicio de comandas simulado (`GATEWAY_MODE=fake`) la comanda queda registrada en `rttmp` pero no llega a cocina ni aparece en el consumo de la cuenta. Ahora el aviso lo dice ("modo de prueba") en vez de un "registrada" que parece no hacer nada. En producción (`soap`) no hay aviso.
- Pruebas: front 125.

### Imágenes de los productos (2026-11-20 y 2026-11-23)
- **Diagnóstico:** la carpeta es la misma que usaba el sistema antiguo (`img/Restaurantes`, 163 archivos) y el nombre sale de `rtalb.rtalbnimg`, igual que en el PHP. En la base, solo 1 de 1869 platos activos tiene un nombre (`TABLA MEXICANA.jpg`, que no existe). Los 163 archivos son imágenes genéricas de una plantilla que ningún producto referencia: el sistema antiguo tampoco las mostraba.
- **Subir desde el administrador** (`/admin/menu`, columna *Imagen*, botón *Subir imagen*): `POST /api/v1/menu/platos/{cart}/imagen` (multipart, campo `imagen`). Reglas:
  - Solo rol `admin` (`403 SIN_PERMISO_ROL`).
  - **Solo si `rtalbnimg` está vacía** (`409 YA_TIENE_IMAGEN` si ya tiene una que existe). Si la base trae un nombre pero el archivo falta, se repone con ese mismo nombre y no se toca la base.
  - El nombre del archivo lo decide el servidor (`<código>.jpg`), nunca el del archivo recibido.
  - Validación: hasta 5 MB y 40 millones de píxeles; JPG, PNG, WEBP, GIF o BMP; se decodifica con Pillow y se **recodifica** como JPEG de hasta 1600 px (descarta metadatos y contenido ajeno: un `<?php` pegado a un PNG no sobrevive). Errores: `IMAGEN_FALTA`, `IMAGEN_VACIA`, `IMAGEN_INVALIDA`, `IMAGEN_FORMATO`, `IMAGEN_MUY_GRANDE` (422) y `503` si la carpeta no se puede escribir.
  - Se vincula con `UPDATE rtalb SET rtalbnimg = … WHERE … AND rtalbnimg está vacía` y se descarta la caché del menú para que la imagen aparezca de inmediato.
- **Dónde se guardan:** lo subido va a un volumen propio (`IMAGENES_SUBIDAS_DIR`, `/data/subidas`, volumen `imgsubidas`); la carpeta heredada queda intacta y de solo lectura. Al mostrar, se busca primero en lo subido y luego en la heredada, sin distinguir mayúsculas. Hay que reconstruir la imagen del backend una vez (`docker compose up -d --build backend`). El sistema PHP antiguo no ve estas imágenes.
- Verificado en vivo contra la base de Docker (se deshizo todo): garzón 403, archivo falso 422, admin 201, `rtalbnimg` quedó `01001.jpg`, la imagen se sirvió como WebP, segunda subida 409. Pruebas: backend 277, front 130.

### Revisión para publicar en un servidor web (2026-11-23)
- **Imágenes de productos:** `GET /menu/platos/{cart}/imagen` es **pública a propósito** (la usa `<img src>`, que no envía el JWT). Solo sirve imágenes de producto de las carpetas configuradas, nunca otro archivo; ahora tiene un límite por IP (`RATE_LIMIT_IMAGENES`, 1200/min) en vez de estar exenta, porque convertir una imagen cuesta CPU. Las fotos de un menú no son sensibles; si se prefiere privadas habría que pedirlas con el token y mostrarlas como blob.
- **Subir imágenes:** exige sesión de administrador y está limitada (60/hora). Si hay un proxy delante, **debe permitir cuerpos de 6 MB** en `/api/v1/menu/platos/*/imagen` (nginx: `client_max_body_size 6m;`, su valor por defecto es 1 MB y devolvería 413; Caddy no limita). La carpeta `IMAGENES_SUBIDAS_DIR` debe ser **persistente y escribible** por el servicio (volumen en Docker; en un servidor sin Docker, una carpeta con permisos).
- **Todo el personal tras una sola IP:** los límites de intentos son por IP. Con el servidor en internet y todos saliendo por la IP del club, 10 logins por minuto se agotan al inicio de turno. Nuevo `RATE_LIMIT_LOGIN_IP` (por defecto 10/minuto): subirlo (p. ej. 60/minuto) y `PROXY_HOPS=1` para ver la IP real del cliente. El límite por usuario (10 cada 10 min) no cambia, así que la protección contra adivinar una clave se mantiene.
- **Sigue siendo público a propósito:** `GET /auth/usuarios` (acceso rápido) y `GET /health`. Ver las decisiones abiertas: en internet el primero conviene restringirlo.
- Pruebas: backend 279.

### Pendiente / decisiones abiertas
`GET /auth/usuarios` sigue público; roles reales para autorizar eliminar comanda; hash de clave fuerte (requiere tabla propia); servicio SOAP real sin probar (192.168.0.2 no es alcanzable desde esta PC).

---

## 2026-11-13 · Pantallas de mesas, pedidos y comanda conectadas al backend *(sin commit al escribir esto)*

El equipo de front subió las pantallas nuevas (`808abf5`: `/inicio`, `/pedidos`, `/pedidos/cuentas/:mesa`, `/mesas`). Estaban **100 % simuladas**: sus stores traían datos inventados y no llamaban a la API; además el build de producción incluía esos datos. Ahora usan el backend real.

### Decisiones acordadas

| Tema | Decisión |
|---|---|
| Reservar mesa / estado "reservada" | Quitado (la base solo tiene libre y ocupada) |
| "Por cobrar" y "Liquidar cuenta" | Quitados. Pedir cuenta pasa a **Imprimir cuenta**; liquidar es del módulo de caja |
| Agregar y quitar cuentas | Botones con reglas: agregar suma una; quitar solo la última y sin consumo |
| Regla "cuentas ≤ comensales" | Quitada (no existe en el sistema antiguo) |

### Backend

| Cambio | Detalle |
|---|---|
| `perfil.cven` | El login devuelve el código de mesero del usuario (va en el token). Ocupar y modificar mesa ya no exigen `cven`: se usa el del usuario |
| Mesas enriquecidas | `GET /salon/areas/{caco}/mesas` y `/salon/parametros` devuelven `capacidad` (sillas), `posx`, `posy` y, si está ocupada, `comensales` del folio, `mozo`, `cven`, `apertura` (ISO), `cuentas` y `consumo`, en una sola consulta. **`comensales` pasó a significar los del folio; las sillas son `capacidad`** |
| `GET /salon/mesas` | Todas las mesas del local del usuario en una llamada (el front cuenta ocupadas por área) |
| `GET /salon/folios/{nfol}/detalle` | Cuentas del folio con cliente y líneas de consumo, en 2 consultas (sin una por cuenta) |
| `POST /folios/{nfol}/cuentas/{ncta}/comandas` | **El servidor arma la comanda**: el cliente solo envía `{ cart, cant }`. Precio (con la lista de la cuenta), centro de producción e insumos salen de la base; `rttmp` queda con las mismas filas que generaba el navegador antiguo. Corrige que el servidor aceptaba el precio enviado por el cliente. `POST /comandas` sigue disponible como bajo nivel |
| Insumos | Cantidad total = producto + merma (así está en 1,06 millones de filas reales de `rtcia`; el JS antiguo tenía un error de concatenación de textos que daba otro resultado según los decimales) |
| `GET /clientes` | La búsqueda por nombre ahora también devuelve `nruc` |
| Ficha del plato | `/menu/platos/{cart}` devuelve `descripcion` |
| Sesiones anteriores | Un refresh token sin `cven` responde `401 SESION_DESACTUALIZADA` y el front cierra la sesión: hay que ingresar otra vez |
| Código | `modules/comandas/armar.py` (caso de uso), `catalogo_menu.py` (adaptador al módulo menú, sin que `comandas` importe `menu`), puertos nuevos; 3 endpoints, 76 pruebas unitarias |

### Frontend (`rt300-frontend`)

| Cambio | Detalle |
|---|---|
| Capa de datos | `features/pedidos/{esquemas,api,mapeos,hooks}.ts` (zod + TanStack Query). `store.ts` quedó solo con estado de pantalla |
| Componentes | `PlanoMesas`, `DesplegableArea`, `CabeceraMesa`, `PanelMesa`, `FormularioOcupar`, `ResumenMesa`, `TodasLasCuentas`, `ComandaNueva`, `DatosCuentasPage` leen y escriben por la API |
| Comanda | Menú real: 18 secciones y 124 subsecciones, productos con precio de la base |
| Administración | `/mesas` usa las mesas reales; tocar una mesa la abre en Pedidos. Se eliminaron `ModalMesa`, el store y los tipos del prototipo |
| Mockup | `simulados/pedidos.ts` y `salon.ts` se conservan con tipos propios, sin uso. **El adaptador del mockup solo cubre el login** |
| Build | El bundle de producción ya no contiene datos de prueba (comprobado) |
| `features/pedidos/README.md` | Nuevo: flujo de datos, endpoints, reglas, mapeos y pendientes |

### Verificado

En el navegador con la base real: carga de 20 mesas de "HOYO 19 PLANTA BAJA" (mesa 01 ocupada, Bs 2.084), renovación automática del token, ocupar la mesa HPB02, abrir Nueva comanda con el menú real, enviar 3 productos (`POST …/comandas → 201`, `rttmp` con 2 líneas, 7 insumos y 5 componentes con cantidades coherentes), agregar una cuenta (`PATCH → 200`), búsqueda de clientes de la agenda y la confirmación de habilitar. Se verificó el cierre de sesiones anteriores. `npx tsc -b`, `npm run lint` y `npm run build` pasan; 76 pruebas del backend en verde. Las pruebas escribieron en la copia de la base: la mesa quedó libre y se borraron las filas de prueba de `rttmp`.

### Pendiente

Insumos modificables, extras y textos en la comanda; pantalla de eliminar y reimprimir comandas; búsqueda en todo el menú; imágenes de platos; ampliar el mockup. Con `GATEWAY_MODE=fake` la comanda no aparece en el consumo (la crea el servicio real).

---

## 2026-11-18 · Frontend: comanda en página propia, comandas de la mesa y endurecimiento del front *(sin commit al escribir esto)*

Solo frontend (`rt300-frontend`); sin cambios de backend ni de base de datos.

- **Nueva comanda** ya no es un modal: es la página `/pedidos/comanda/:codigo/:cuenta` (categorías → productos → resumen), responsiva para celular, tablet y escritorio.
- **Borrador temporal** de lo elegido en `sessionStorage`, por folio y cuenta; se borra al registrar, al confirmar la salida y a las 12 horas.
- **Comandas de la mesa** (usa los endpoints que el backend ya tenía): `GET /folios/{nfol}/comandas`, `POST /comandas/reimprimir` y `POST /comandas/eliminar`, con motivo y usuario autorizador (la clave solo para eliminar).
- **Seguridad en el front:** las respuestas y lo enviado se validan con zod; el envío manda solo código y cantidad (1 a 99 por producto, hasta 100 productos); el borrador guardado se descarta si se altera; los botones deshabilitados no se pueden saltar desde el inspector (los controladores vuelven a comprobar); se evita el doble envío; la clave del autorizador va en un campo de contraseña, no se guarda y se borra al cerrar o fallar. La autorización real sigue siendo del servidor.
- **Resumen de la comanda:** eliminar un producto, vaciar la comanda, nota por producto, extras y centro de producción (usan `/menu/.../extras` y `/menu/platos/{cart}/centros-produccion`; el envío manda `glos`, `extras` y `ccpd`).
- Detalle y pruebas: [README de pedidos](../rt300-frontend/src/features/pedidos/README.md).

---

## 2026-11-09 · Corrección de arquitectura: respuestas tipadas y tokens

Se detectaron tres desviaciones respecto a la arquitectura documentada y se corrigieron.

| Desviación | Corrección |
|---|---|
| Los `schemas.py` solo tenían modelos de **entrada**; las rutas hacían `jsonify` de diccionarios con columnas legacy. | **Modelo de salida (`…Out`) por endpoint** en los 6 módulos y `core/respuesta.py` con `responder()`. Solo salen los campos declarados. |
| La ruta de login armaba los tokens y el perfil. | Nuevo `modules/auth/tokens.py` (`EmisorTokens`: emitir, renovar, cerrar sesión). Las rutas de auth quedan en 3 líneas. |
| El front manejaba tokens dentro de la feature (`features/auth/api.ts`). | Nuevo `revocarSesion()` en `lib/http.ts`, donde la arquitectura del front ubica los tokens. |

Otros cambios derivados:

- **Cierre de una fuga de datos:** `GET /clientes?codigo=` devolvía la fila completa de `gbage` (fecha de nacimiento, datos personales…). Ahora devuelve `{ codigo, nombre, nruc, ndid, lpre }`; `lpre` es la lista de precio, que la toma de pedido necesita. **Es el único cambio de contrato** de esta corrección.
- **Orden determinista:** las alternativas de un insumo (`rtial`) se devolvían sin `ORDER BY`, así que el orden dependía de SQL Server. Ahora van por `rtialcins, rtialitem`.
- `/health` y los demás endpoints usan el mismo mecanismo de respuesta.
- Nuevos archivos: `core/respuesta.py`, `core/salidas_comunes.py`, `modules/auth/tokens.py`. Los esquemas de entrada de `cuentas` pasaron de `routes.py` a `schemas.py`.

**Cómo se verificó que no se rompió el contrato:** se guardaron 35 respuestas reales (lecturas, errores y login) antes del cambio y se compararon
después: 33 idénticas byte a byte; las otras dos son las cambiadas a propósito (cliente por código y el orden de alternativas, con el mismo contenido).
Además se probó en vivo el flujo de escritura (ocupar, modificar, editar cuenta, guardar, reintentar, reimprimir, habilitar, rechazo de clave de
supervisor) y la sesión: antes de «Salir» el refresh token da 200 y después da `401 TOKEN_REVOCADO`. Pruebas unitarias: de 50 a **60**
(`test_respuesta.py` y `test_tokens.py`).

---

## 2026-11-09 · Login del frontend conectado al backend

### Frontend (`rt300-frontend`)

| Archivo | Cambio |
|---|---|
| `src/lib/env.ts` | `APP_MODE` pasa de `'mockup'` a `'production'`: el front usa la API real. **El mockup no se borró**; vuelve con `'mockup'`. |
| `src/features/auth/esquemas.ts` | `esquemaRespuestaUsuarios` espera `{ usuarios: [...] }`, el formato real (las listas del backend siempre vienen envueltas). |
| `src/features/auth/api.ts` | `listarUsuarios` devuelve la propiedad `usuarios`. `cerrarSesion` delega en `revocarSesion()`. |
| `src/lib/http.ts` | Nuevo `revocarSesion()`: lee los tokens **antes** de que se limpie la sesión y los envía explícitos (access en `Authorization`, refresh en el cuerpo) con el cliente sin interceptores. Antes el cierre de sesión salía sin token (el interceptor corre después de `cerrar()`) y el backend no podía revocarla. |
| `src/simulados/adaptador.ts` | El mockup responde `/auth/usuarios` con `{ usuarios }` para seguir el mismo contrato. |
| `src/features/auth/README.md` | Contrato real, tabla de códigos de error, pasos para conectar, usuarios de prueba reales y esta lista de cambios. |

### Backend (`rt300-backend`)

| Archivo | Cambio |
|---|---|
| `modules/auth/*` | `POST /auth/login` devuelve `perfil.local` con el **nombre del local** (`vtloc.vtlocdesc`, p. ej. «RESTAURANTE HOYO 19»), que el front exige como texto. El servicio devuelve ahora `ResultadoLogin(usuario, local)`; el repositorio gana `nombre_local()`. |
| `core/error_handlers.py` | Los errores HTTP genéricos 400, 404, 405, 413 y 429 llevan código y mensaje en español (`DEMASIADOS_INTENTOS`, `NO_ENCONTRADO`…). El front muestra el mensaje del servidor cuando no tiene uno propio para el código, y antes salía el texto en inglés de Werkzeug. |
| `tests/unit/test_auth_service.py` | Ajustado al nuevo resultado y comprueba `local`. |

### Verificado

En el navegador: la lista carga los 89 usuarios reales; clave incorrecta → 401 y cuenta el intento; `GP1`/`123456` entra a `/mesas` mostrando
«GARZON 1 HOYO 19»; «Salir» responde 200 y vuelve al login. `npx tsc -b`, `npm run lint` y las 50 pruebas del backend pasan.
Con 12 logins seguidos el 11.º responde `429 DEMASIADOS_INTENTOS`.

---

## 2026-11-09 · Seguridad y arquitectura (backend)

### Usuario de base de datos con permisos mínimos
- `docker/db/init.sql` crea el login `rt300_app` con solo `db_datareader` + `db_datawriter` (sin DDL, sin `sysadmin`). La contraseña entra por una
  variable de `sqlcmd` (`APP_DB_PASSWORD`), no está fija en el repositorio.
- El backend usa `rt300_app`. `prueba` / `prueba` (sysadmin) queda solo para explorar con un cliente SQL en desarrollo.
- Comprobado: puede leer y escribir (ocupar/habilitar mesa) y `CREATE TABLE` da *permission denied*.

### Separación por local
- Un usuario solo opera mesas, folios y comandas **de su local** (`cloc` del token); lo demás responde `403 OTRO_LOCAL`.
  Mesa → local por su área (`rtmsa.rtmsacaco → rtaco.rtacocloc`); folio → `rtfol.rtfolcloc`.
- Aplicada en todos los servicios (salon, clientes, comandas, cuentas) mediante `core/acceso.py`. Antes de activarla se comprobó en los datos
  reales que todas las mesas y folios tienen local, para no romper casos legítimos.

### Gateway SOAP configurable
- `GATEWAY_WSDL_URL` acepta **la misma URL que usaba el PHP** (`SYS_WEBSERVICE_DIR`), con o sin `?WSDL`. En el servidor del club basta con
  `GATEWAY_MODE=soap` y esa variable.
- El servicio real no se pudo probar desde el entorno de desarrollo (`192.168.0.2` no responde); el cliente está cubierto con pruebas de contrato
  usando un cliente falso.

### Refactor SOLID
- `app/domain/` sin Flask ni SQL (`Usuario`, `Mesa`, `UnitOfWork`).
- Cada módulo con `ports.py` (contratos `Protocol` + dataclasses), `repository.py` (SQL), `service.py` (casos de uso con dependencias inyectadas).
- `app/composition.py` como único sitio donde se eligen las implementaciones concretas.
- `with uow:` reemplaza los `commit`/`rollback` manuales.
- Gateway con interfaces pequeñas (`AltaComandaGateway`, `GestionComandaGateway`, `EstadoCuentaGateway`), registro por `GATEWAY_MODE` y
  `DllGateway` instanciable.
- `comandas` dividido en `guardar.py` y `administrar.py`; ningún módulo importa el repositorio de otro.
- Pruebas unitarias con repositorios falsos: de 1 a **50**.

### Imágenes de platos
- `img/Restaurantes` (163 archivos, 3,4 MB) copiada del proyecto antiguo y montada de solo lectura en el contenedor.
- En la BD copiada solo 1 de 2155 platos tiene imagen asignada y ese archivo no existe, así que casi todo muestra el placeholder.

---

## 2026-11-06 · Backend, base de datos y Docker (commits `53f5b4a` y `3d366ab`)

### Base de datos y Docker
- SQL Server 2017 **Developer** en Docker (Express limita a 10 GB y la BD pesa ~7 GB + log de ~26 GB al restaurar).
- Restauración del `.bak` con `docker/db/init.sql` (~28 min, 425 tablas). Docker Desktop no veía la unidad `F:`, así que el backup se copia a
  `docker/backup/tbpos_new.bak` (ignorado por git).
- Puertos publicados solo en `127.0.0.1`; Flask sin depurador interactivo; `FLASK_ENV` por defecto `production`.

### API REST v1 (37 endpoints)
Módulos `auth`, `salon`, `clientes`, `menu`, `comandas` y `cuentas`, portados desde `RT300a/b/c.php` y `RT303.php` con la misma lógica.
Equivalencia función a función en [01-backend-flask.md §5](01-backend-flask.md). Colección de 38 requests en `docs/bruno/`.
No se portó `datos_modifica_insumo_rt300c`: está marcada «Eliminar» en el PHP y el JS no la llama.

### Mejoras de comportamiento respecto al PHP

| Antes (PHP) | Ahora | Por qué |
|---|---|---|
| `NroSerial`: SELECT y luego UPDATE | `UPDATE … OUTPUT` atómico | Evita folios/transacciones duplicados |
| Dos garzones podían ocupar la misma mesa | La toma es atómica; el segundo recibe `409 MESA_OCUPADA` | Concurrencia |
| Guardar comanda sin validar la cuenta | Exige que la cuenta esté abierta | Evita datos huérfanos |
| Editar cuenta sin validar la mesa | Exige mesa ocupada y del mismo folio | Idem |
| El servicio validaba la clave del supervisor | El backend la valida antes de escribir en `rttmp` | No dejar filas huérfanas |
| Si el servicio fallaba tras el commit, `rttmp` quedaba huérfana | El error trae `ntmp` y existe `POST /comandas/{ntmp}/reintentar` | Reintento idempotente |
| Una consulta por fila (precios, insumos, cuentas, detalle) | JOIN / `OUTER APPLY` / `IN (…)` por lote; INSERT de `rttmp` en lote | Rendimiento |
| SQL concatenado | Todo parametrizado | Inyección SQL |
| `new data()` compartía el enlace ODBC y dejaba datos vacíos | Una conexión por petición, resultados materializados | Ver [01 §12](01-backend-flask.md) |
| Bug: al guardar el NIT se preguntaba por la variable equivocada (`rtcfr`) | Corregido (actualiza o inserta) | Error del PHP |
| Área 0 del usuario = «sin área» sin mesas | Se usa la primera área del local | Pantalla vacía |

### Seguridad
- JWT de 15 min + refresh de 1 día; `logout` revoca ambos tokens.
- Login sin enumeración de usuarios (mismo mensaje en los casos de fallo).
- Límites: login 10/min por IP, `/auth/usuarios` 30/min, eliminar comanda 20/min; cuerpo máximo 1 MB.
- Imágenes con anchos fijos y sin salir de la carpeta; errores 500 sin detalle interno, con `request_id`.

---

## 2026-11-26 · Nombre del negocio *(sin commit al escribir esto)*

- El ingreso ya no dice "Club de Campo" fijo: `GET /api/v1/negocio` (público, solo el nombre) entrega `gbpmt.gbpmtnomb`.
- El administrador puede cambiarlo en **Ajustes** (`GET`/`PUT /api/v1/negocio/ajustes`). Se guarda en un SQLite propio (`AJUSTES_DB`), **no** en `gbpmt`, que la comparte el resto del sistema.
- Instalación Windows: `configurar.ps1` define ahora `AJUSTES_DB` e `IMAGENES_SUBIDAS_DIR` dentro de la carpeta de datos.
- Respaldos: incluir el archivo de `AJUSTES_DB` (en Docker, volumen `appdata`).

## Pendientes y decisiones abiertas

| # | Tema | Estado |
|---|---|---|
| 1 | **Servicio de comandas real** (SOAP en `192.168.0.2`): probar `?WSDL` desde la red del club y fijar `GATEWAY_MODE=soap` | Pendiente de red |
| 2 | **Credencial hacia el servicio** (`GATEWAY_PASSWORD`): ¿valida clave o solo usuario? | Decisión |
| 3 | **`GET /auth/usuarios` público** (lo usa el carrusel de acceso rápido del front): ¿se mantiene? | Decisión |
| 4 | **Roles reales** y quién puede autorizar eliminar comandas (hoy `ADMIN_USERS` / `CAJERO_USERS`) | Decisión |
| 5 | **Hash fuerte de claves** en una tabla propia (primera modificación de esquema) | Requiere aprobación |
| 6 | Producción: TLS con certificado validado, Redis para límites y revocaciones si hay varias instancias, `pip-audit` | Pendiente |
| 7 | Pantallas del front posteriores al login (mesas, comanda, cuentas, estado de cuenta) | Equipo de front |
| 8 | Pruebas de integración contra la BD y pruebas de API | Pendiente |

## Efectos en la copia local de la base

Las pruebas en vivo ocuparon y liberaron la mesa `HPB02`: quedaron folios anulados y los contadores `rtsrl` avanzaron. Las filas de prueba
creadas en `rttmp` se borraron. La base de Docker es una **copia de producción**: no usar `docker compose down -v` (obliga a restaurar de nuevo).

## Historial de commits

| Commit | Fecha | Contenido |
|---|---|---|
| `aa6640d` | 11-06 | Estructura inicial y documentación |
| `53f5b4a` | 11-06 | Docker: SQL Server Developer, restauración del backup, puertos locales |
| `3d366ab` | 11-06 | Backend completo: API, arquitectura limpia, seguridad base, pruebas |
| `e19d920` | 11-09 | Imágenes de platos, usuario de BD mínimo, acceso por local, SOAP configurable, refactor SOLID y documentación |
| `3074a55` | 11-09 | Login del frontend (equipo de front) |
| `79d5338`, `e1969fe` | 11-09 | Conexión del login con el backend, corrección de arquitectura (respuestas tipadas, tokens) y documentación |
| `808abf5` | 11-12 | Pantallas nuevas del front (equipo de front, aún simuladas) |
| *(pendiente)* | 11-13 | Pantallas de mesas, pedidos y comanda conectadas al backend |
