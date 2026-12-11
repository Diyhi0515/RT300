# 06 · Auditoría del proceso de comanda (backend y frontend)

Fecha: 2026-12-10 (con registro real autorizado el mismo día) · Alcance: todo el recorrido de una comanda, desde elegir la mesa hasta que el servicio la recibe, y las acciones
de administración sobre comandas ya hechas (reimprimir y eliminar).

> Primera vuelta. La segunda auditoría, con el estado de cada hallazgo después de las correcciones, está en [07-auditoria-profunda-comandas.md](07-auditoria-profunda-comandas.md).

Documentos relacionados: [01 backend](01-backend-flask.md) · [CAMBIOS](CAMBIOS.md) · scripts de esta auditoría en [`auditoria-comandas/`](auditoria-comandas/).

## 1. Resumen

| Severidad | Cantidad | Qué es |
|---|---|---|
| Alta | 5 | Reintento sin dueño (B-01), reimprimir sin clave (B-02), clave del autorizador con colisiones (B-03), envío sin idempotencia (B-05), tiempo de espera del cliente menor que el del servicio (F-01) |
| Media | 9 | Autoaprobación (B-04), reintento sin uso en el front (B-06), transacciones huérfanas (B-15), precio mostrado distinto al cobrado (B-07), 500 con la base caída (B-10), retroceso del navegador sin aviso (F-02), extras sin subsección (F-03), funciones sin pantalla (F-04) y base apagada sin reinicio automático (O-01) |
| Baja | 8 | Precios en 0 (B-08), mensaje confuso (B-09), lint (B-11), documentación (B-12), pantallas pequeñas (F-05, F-06), accesibilidad (F-07), cuenta cerrada (F-08) |
| Informativa | 6 | Comportamientos correctos o decisiones por confirmar |

El registro real de comandas **sí se probó**, con autorización, contra el servicio simulado (`GATEWAY_MODE=fake`, no llega a cocina).
Se escribieron 12 transacciones de prueba en `rttmp` (312829 a 312840), se revisaron y **se borraron todas**: la tabla volvió a sus
2 463 089 filas. El contador `rtsrl` quedó adelantado en 12 (de 312829 a 312841): es un salto de numeración sin efecto.
Lo único que sigue sin verificarse es el servicio SOAP real y los extras (la base no tiene ninguno definido).

## 2. Entorno de la prueba

- Backend en Docker (`rt300-backend-1`), `GATEWAY_MODE=fake` (el servicio de comandas está simulado; no llega a cocina). Las fallas y la lentitud del servicio se simularon con `simular_servicio.py`, que arma una segunda instancia de la aplicación con un servicio falso y la misma base.
- Base `tbpos_new` en el contenedor `rt-axon-db` (puerto 1434). Estaba **apagada** (ver O-01); se encendió para poder probar.
- Frontend con `npm run dev` (se apagó al terminar). Navegador integrado en 1300×700, 768×1024, 975×440 y 390×800.
- Usuarios de prueba GP1 (garzón) y GP2 (administrador), clave de pruebas.

## 3. Lo que se ejecutó

| Prueba | Resultado |
|---|---|
| Backend `pytest tests/unit` | 298 pasan |
| Frontend `vitest`, `tsc -b`, `eslint` | 146 pasan, sin errores |
| `ruff check app` | 1 error (B-11) |
| 31 envíos inválidos a `POST /folios/{f}/cuentas/{c}/comandas` | todos se rechazan con el código esperado, sin 500 y sin escribir (script `validacion-enviar.mjs`) |
| Cuerpo roto, lista en vez de objeto, `text/plain`, 2 MB | 422, 422, 422, 413 |
| Folio de otro local (enviar, listar) | 403 `OTRO_LOCAL` |
| Listar comandas, motivos, mesa distinta, sin parámetro | correcto (404 `SIN_COMANDAS` cuando no hay) |
| Eliminar / reimprimir con 10 casos inválidos | correcto salvo B-02 (script `lectura-y-autorizacion.mjs`) |
| Pruebas con datos simulados de los hallazgos de backend | 6 pasan, es decir, **los 6 comportamientos existen** (`prueba_hallazgos_backend.py`) |
| Colisiones del hash de clave (1 000 000 claves de 6 dígitos) | solo 1505 valores distintos (B-03) |
| Registro real por la API (1 envío, 1 idéntico, 1 reintento, 5 en paralelo) y desde la pantalla | 201 cada uno; `rttmp` correcto (sección 6) |
| Servicio simulado: caído, rechaza, error inesperado, lento (25 s), reintento doble | 502, 400, 502, 201 en 25,2 s, 200 y 200 (sección 6) |
| Frontend en pantalla (lista en la sección 6) | tarjetas, límites, notas, centros, vista previa, confirmaciones, borrador y 4 tamaños de pantalla |

## 4. Hallazgos del backend

### B-01 · Alta · Reintentar una comanda no comprueba de quién es
- **Dónde:** `rt300-backend/app/modules/comandas/guardar.py:45-48` (`reintentar`) y `routes.py:30-34`.
- **Qué pasa:** `POST /comandas/{ntmp}/reintentar` recibe `ntmp`, `nfol` y `ncta` y vuelve a invocar al servicio. Solo valida que el
  `nfol` sea del mismo local. No comprueba que la transacción `ntmp` la haya creado ese usuario, ni que sea de ese folio y cuenta.
- **Evidencia:** prueba A: se reintentó la transacción 12345 (ni existe) contra otro folio y cuenta, y el servicio se invocó con esos datos.
  En vivo: reintentar la 312829 ya procesada devolvió 200 y creó otra comanda (900002). Las transacciones son consecutivas (`rtsrl`), así que se pueden adivinar.
- **Impacto:** un garzón puede reenviar o redirigir una comanda ajena a otra cuenta de su local.
- **Recomendación:** guardar quién creó cada transacción (usuario, folio, cuenta, estado) y exigir que coincida; rechazar si ya se procesó.

### B-02 · Alta · Reimprimir no pide la clave del autorizador
- **Dónde:** `administrar.py:59` (`_validar_autorizador(b.uaut, None)`).
- **Qué pasa:** `eliminar` valida la clave; `reimprimir` solo comprueba que el usuario autorizador exista y esté habilitado.
- **Evidencia:** en vivo, `reimprimir` con autorizador `GP2` y sin clave pasó el paso del autorizador y llegó a `ITEMS_NO_VIGENTES`.
  Prueba D: con un autorizador cualquiera se reimprime sin clave.
- **Impacto:** cualquiera puede reimprimir comandas (consumo de papel, cocina duplicada) escribiendo un nombre de usuario válido.
- **Recomendación:** pedir la clave igual que en eliminar, o decidir (y documentar) que reimprimir no necesita autorización. Hoy la
  [doc 01](01-backend-flask.md) afirma que el backend valida la clave sin distinguir.

### B-03 · Alta · La clave del autorizador se puede adivinar
- **Dónde:** `rt300-backend/app/core/legacy_password.py:75-77` y `routes.py:50-53` (límite de `eliminar`).
- **Qué pasa:** el hash heredado es una suma ponderada de los caracteres. De 1 000 000 claves numéricas de 6 dígitos salen solo **1505
  valores**; hasta 8221 claves distintas dan el mismo valor. Ejemplo: `000001`, `010100` y `100010` valen igual, así que cualquiera sirve.
- **Evidencia:** cálculo directo sobre las 1 000 000 claves. En vivo, el límite es 20 por minuto **por IP**: se aceptaron 14 intentos
  erróneos seguidos antes del 429, y no hay bloqueo por usuario autorizador.
- **Impacto:** con unos 1500 intentos (cerca de 75 minutos al ritmo permitido) se acierta cualquier clave de 6 dígitos. Todo el club
  comparte IP, así que además un intento malicioso puede bloquear a los demás.
- **Recomendación:** hash fuerte en una tabla propia (ya figura como pendiente), bloqueo por usuario autorizador y límite por usuario.

### B-04 · Media · Cualquier usuario puede autorizar, incluido el que pide
- **Dónde:** `administrar.py` `_validar_autorizador`: solo exige que exista y esté habilitado.
- **Evidencia:** prueba E: un garzón se autoriza a sí mismo la eliminación con su propia clave.
- **Impacto:** el control de supervisor no obliga a que sea otra persona ni a que tenga un rol de supervisión.
- **Recomendación:** exigir rol y que sea distinto del solicitante. Depende del mapeo de roles pendiente.

### B-05 · Alta · Enviar dos veces crea dos comandas
- **Dónde:** `armar.py` `enviar` y `guardar.py` `guardar` (cada llamada pide un `ntmp` nuevo).
- **Evidencia en vivo:** dos envíos idénticos produjeron las transacciones 312829 y 312830 y dos comandas (900000 y 900001). Prueba C: lo mismo con datos simulados.
  Reintentar dos veces la misma transacción llamó dos veces al servicio (prueba B y simulación S6).
- **Impacto:** con un doble clic en red lenta, una reconexión o el problema F-01, la cocina recibe la comanda repetida.
- **Recomendación:** una clave de idempotencia por intento (la crea el cliente), o rechazar el mismo contenido de la misma cuenta en una ventana corta.

### B-06 · Media · El error del servicio trae un número para reintentar, pero la pantalla no lo usa
- **Dónde:** `guardar.py:51-56` (mensaje con `ntmp`) frente al frontend, que no llama a `reintentar` en ninguna parte.
- **Qué pasa:** cuando el servicio de comandas falla, las filas de `rttmp` ya están guardadas. La pantalla muestra "El servicio de
  comandas no está disponible" (el texto del servidor con el número se oculta, porque `GATEWAY_UNAVAILABLE` tiene un texto propio en
  `lib/mensajesError.ts`) y el garzón vuelve a pulsar Registrar: se crea otra transacción y la primera queda huérfana, o se duplica.
- **Documentación errónea:** `docs/02-frontend-react.md:168` dice que la UI ofrece «Reintentar» sin duplicar. No existe.

### B-07 · Media · El precio que se ve puede no ser el que se cobra
- **Dónde:** `menu/repository.py` `platos` (muestra `inpvapvta`, solo la lista base y sin convertir moneda) frente a `menu/service.py:42`
  y `:87-95` (el servidor usa la lista del cliente de la cuenta y convierte Bs/USD).
- **Estado:** latente. No se puede reproducir con esta base: todos los clientes tienen lista 0 y los precios están en moneda 0/1.
  Con un cliente con lista 1-4, o un precio en dólares, el total de la pantalla (y la vista previa) difiere de lo cobrado.
- **Extras:** misma situación; la pantalla usa el importe crudo del extra.

### B-08 · Baja · Productos a Bs 0,00
- 70 productos activos tienen precio 0 en `inpva` (por ejemplo `11008 CALDO DE PECHO`, `5601014 UBRE DE RES`). Se listan a Bs 0,00 y se
  pueden pedir (`DetalleComanda.pvta` acepta 0). Confirmar con el negocio si es por peso o cortesía.
- Un producto activo **sin** fila de precio haría fallar toda la comanda con `SIN_PRECIO`. Hoy hay 0.

### B-09 · Baja · Mensaje confuso con un producto que no existe
- `menu/service.py:41` revisa el precio antes que el producto: un código inexistente responde "No existen precios de venta para el
  Articulo", no `PLATO_NO_EXISTE`.

### B-10 · Media · Con la base caída, el login responde 500
- **Evidencia:** con `rt-axon-db` apagada, `POST /auth/login` devolvió `500 ERROR_INTERNO`; `GET /health` sí respondió `503 degraded`.
- **Recomendación:** traducir el fallo de conexión a 503 para que la pantalla diga "servicio no disponible" y no "error interno".

### B-11 · Baja · Orden de importaciones (lint)
- `ruff check app`: I001 en `app/modules/menu/administrar_imagenes.py` (cambio del 2026-12-04). Se arregla con `ruff check --fix`.

### B-12 · Baja · Documentación contradictoria
- `rt300-backend/README.md:67` y `docs/01-backend-flask.md:199` listan `POST /comandas`; ese endpoint se eliminó (`CAMBIOS.md:137`) y
  no existe (la lista real de rutas está en la sección 7). `CAMBIOS.md:227` dice lo contrario que `CAMBIOS.md:137`.
- `docs/01-backend-flask.md:203` sugiere que el backend valida la clave en eliminar y reimprimir; solo en eliminar (B-02).

### B-13, B-14, B-15
- **B-13:** si una mesa no tiene comandas, la API responde 404 `SIN_COMANDAS`. El frontend lo convierte en lista vacía (`api.ts` `listarComandasMesa`). Funciona; la semántica es discutible.
- **B-14 (corregido):** una primera lectura de la ficha de `01001` mostraba centro `0`, pero esa consulta se hizo con `cpxc=N`. Al registrar de
  verdad, el servidor resolvió el centro `2 - COCINA HOYO 19`. No es un problema: «Centro del local (por defecto)» es correcto.
- **B-15 · Media · Transacciones huérfanas:** si el servicio falla, rechaza o se cae, las filas de `rttmp` quedan guardadas sin procesar y nadie las
  limpia (comprobado en vivo con 312836, 312837 y 312838). El rechazo (`COMANDA_RECHAZADA`) ni siquiera ofrece reintento. Se acumulan en la tabla que
  usa el servicio de comandas.

## 5. Hallazgos del frontend

### F-01 · Alta · La pantalla se rinde a los 20 s y el servicio espera hasta 30 s
- **Dónde:** `rt300-frontend/src/lib/http.ts:63` (`timeout: 20_000`) frente a `docker-compose.yml` (`GATEWAY_TIMEOUT_SECONDS: 30`).
  `enviarComanda` (`features/pedidos/api.ts`) usa el cliente normal.
- **Qué pasa:** si el servicio SOAP real tarda entre 20 y 30 s, la pantalla muestra "El servidor tardó demasiado", libera el botón
  (`registrando.current = false`, `ComandaPage.tsx`) y el servidor igual termina de registrar. El garzón vuelve a pulsar y se duplica (B-05).
- **Estado:** el tiempo de 20 s sale del código; con un servicio simulado lento de 25 s el servidor sí respondió 201 a los 25,2 s, es decir, después de que la pantalla ya habría fallado.
- **Recomendación:** un tiempo mayor solo para enviar comanda, y consultar el estado antes de permitir otro envío.

### F-02 · Media · El botón Atrás del navegador descarta la comanda sin avisar
- **Dónde:** `ComandaPage.tsx:82` (`useEffect(() => () => borrarBorrador(...))`).
- **Evidencia en vivo:** con 1 producto agregado, `history.back()` volvió a Pedidos sin diálogo y el borrador quedó vacío. La flecha de
  la pantalla sí avisa ("¿Salir sin registrar?"). Salir por la app descarta el borrador a propósito (se pidió así).
- **Recomendación:** avisar también en Atrás (bloqueo de navegación del router) cuando hay productos.

### F-03 · Media · Extras: productos sin subsección no muestran extras
- **Dónde:** `ExtrasProductoModal.tsx:37` (`sinContexto = !seccion || !subseccion`) y `hooks.ts` (`enabled: !!seccion && !!subseccion`).
- 3 platos activos tienen subsección 0. El servidor acepta extras con subsección 0; la pantalla dice "no tiene extras disponibles".
- **No reproducible en vivo:** la tabla `rtext` está vacía (0 extras definidos), así que el flujo de extras solo está probado por los tests.

### F-04 · Media · Funciones del backend sin pantalla
- La API acepta `textos` (textos predefinidos del plato y de la comanda) e `insumos` (quitar o reemplazar), pero la pantalla solo envía la
  nota libre como `glos`, el centro y los extras. Ejemplo: `01001` tiene el texto predefinido «CARNE DE RES» que no se puede elegir.
- Confirmar si el sistema antiguo lo exigía en cocina.

### F-05 · Baja · Tablet horizontal muy baja (975×440)
- La lista de productos queda de 186 px de alto (una fila). El título del producto y el buscador ocupan casi la mitad. En la medida
  no hay desbordes horizontales ni de página.

### F-06 · Baja · Tablet vertical (768×1024)
- El documento supera la ventana por 25 px; hay un pequeño desplazamiento de página.

### F-07 · Baja · Tarjeta de producto: toque que suma y accesibilidad
- `TarjetaProducto.tsx:21`: el `<li>` tiene `onClick` sin rol ni teclado. Se puede agregar con el botón `+` por teclado, pero no con la tarjeta.
  En pantallas táctiles un toque accidental suma una unidad.

### F-08 · Baja · Cuenta liquidada o cerrada
- La pantalla permite abrir `/pedidos/comanda/<mesa>/<cuenta>` de una cuenta liquidada y armar toda la comanda; solo falla al enviar con
  `CUENTA_NO_ABIERTA` (el servidor lo comprueba: `cuenta_abierta`, `armar.py`). El botón de la mesa sí se desactiva. Por lectura de código
  (el envío real a una cuenta cerrada se bloqueó en la prueba).

### F-09 a F-11 · Informativos
- **F-09:** el borrador de 100 productos pesa unos 19,6 KB en `sessionStorage`; se restaura al recargar (F5) y se borra al salir por la app.
- **F-10:** el aviso "198 productos" cuenta unidades, no líneas (100 líneas, 198 unidades).
- **F-11:** `lib/mensajesError.ts` no tiene texto propio para `CUENTA_NO_ABIERTA`, `SIN_PRECIO`, `EXTRA_INVALIDO`, `CENTRO_INVALIDO` ni `OTRO_LOCAL`; se muestra el mensaje del servidor, que está en español y es claro.

## 6. Qué funciona bien (comprobado)

- Validación completa del envío en el servidor: cantidades, longitudes, códigos, extras, centros, textos, insumos y tope de 100 productos; todos devuelven 422 con código.
- El servidor ignora precios del cliente (solo recibe producto y cantidad). Las pruebas de inyección SQL en `cart` no rompen nada.
- Aislamiento por local: folios de otro local devuelven 403 en enviar y listar.
- Numeración de transacciones atómica (`UPDATE ... OUTPUT`), sin carreras.
- Cuerpos grandes: 413. Cuerpos rotos o de otro tipo: 422, nunca 500.
- Pantalla: tarjeta suma al tocar, `−` y `+` funcionan, cantidad máxima 99 con aviso, máximo de 100 productos con aviso, nota en mayúsculas de hasta 100 caracteres,
  centro de producción, vista previa de 40 columnas, confirmación al registrar (cancelar no envía nada), confirmación al salir, borrador que sobrevive a F5, barra inferior en celular sin desbordes (390×800).

### Registro real, comprobado en vivo (2026-12-10, autorizado)

Contra el servicio simulado (`GATEWAY_MODE=fake`) y la base real. Todo lo escrito se borró al terminar.

| Prueba | Resultado |
|---|---|
| Envío por la API: 2 × `01001 HUEVOS FRITOS`, nota «PRUEBA NOTA» | 201, transacción 312829, comanda 900000 |
| `rttmp` tipo 1 | cant 2, precio 3,0, importe 6,0, tipo de cambio 11,21 (igual a `gbpmt`), nota, moneda 1, centro **2**, tipo P |
| `rttmp` tipo 4 (insumo) | `6007001 HUEVOS DE 1RA. CALIDAD`, cantidad **4,0** (2 unidades × 2), centro 2, no quitado |
| Mismo envío otra vez | 201, otra transacción (312830) y otra comanda (900001): **B-05** |
| Reintentar la 312829 ya procesada | 200 y otra comanda (900002): **B-01 / B-05** |
| 5 envíos a la vez | 5 transacciones distintas (312831 a 312835), sin choques |
| Desde la pantalla: 2 unidades, nota «auditoria ui», centro «2 - COCINA HOYO 19», confirmar | quedó en `rttmp` con la nota en `gl08` y el centro 2 en `gl10`; volvió a Pedidos |

Servicio simulado con `simular_servicio.py` (misma base, servicio falso):

| Escenario | Respuesta | Qué queda |
|---|---|---|
| Servicio caído | 502 `GATEWAY_UNAVAILABLE` en 0,3 s, «La transacción 312836 quedó registrada; puede reintentar» | filas en `rttmp` sin procesar (huérfanas) |
| Servicio rechaza la comanda | 400 `COMANDA_RECHAZADA` «Cuenta bloqueada en el servicio (transacción 312837)» | filas en `rttmp` (huérfanas) |
| Error inesperado del servicio | 502 «no está disponible… La transacción 312838 quedó registrada» | filas en `rttmp` (huérfanas) |
| Servicio lento, 25 s | **201 a los 25,2 s** | la pantalla ya se había rendido a los 20 s: **F-01** |
| Reintentar la 312836 (de la caída), dos veces | 200 y 200; el servicio se llamó **dos veces** | duplicado: **B-01 / B-05** |

Limpieza: 12 transacciones (312829 a 312840) y 24 filas; se borraron una a una comprobando que todas llevaban las notas de prueba.
`rttmp` volvió a 2 463 089 filas. `rtsrl` quedó en 312841.

## 7. Mapa del proceso de comanda

1. **Pedidos** (`/pedidos`): mesa → cuenta → `Nueva comanda` (`PanelMesa`, `ResumenMesa`).
2. **Comanda** (`/pedidos/comanda/:mesa/:cuenta`, `ComandaPage`): categorías (`GET /menu/secciones`) → productos (`GET /menu/secciones/{s}/{ss}/platos`) →
   carrito local con borrador en `sessionStorage` (`borradorComanda.ts`) → nota, extras (`GET .../extras`), centro (`GET /menu/platos/{c}/centros-produccion`).
3. **Envío:** `POST /folios/{nfol}/cuentas/{ncta}/comandas` con `{glos, items:[{cart, cant, glos?, ccpd?, extras?}]}`.
4. **Servidor:** `armar.py` valida contra el catálogo, calcula precio, insumos y textos → `guardar.py` escribe `rttmp` (tipos 1 a 5) en una transacción y confirma → gateway (`fake`, `soap`, `dll` o `http`).
5. **Después:** `GET /folios/{nfol}/comandas` lista las vigentes; `POST /comandas/reimprimir` y `POST /comandas/eliminar` (tipos 91 y 90 en `rttmp`); `POST /comandas/{ntmp}/reintentar`.

Rutas reales de comandas hoy: `POST /folios/{f}/cuentas/{c}/comandas`, `POST /comandas/{ntmp}/reintentar`, `GET /folios/{f}/comandas`,
`GET /comandas/motivos-eliminacion`, `POST /comandas/eliminar`, `POST /comandas/reimprimir`.

## 8. Operación

- **O-01 · Media:** el contenedor `rt-axon-db` tenía `restart=no` y quedó apagado desde el 7 de diciembre (reinicio de Docker). Sin él la API
  responde 500 en el login (B-10). Se encendió con `docker start rt-axon-db`. Recomendación: `restart: unless-stopped` en `RT-AXON/docker-compose.yml`.
- **O-02 · Informativo:** el frontend no corría (nada escuchaba en 5173). Se levantó con `npm run dev` solo para la prueba y se apagó.

## 9. Cómo repetir las pruebas

```powershell
node docs/auditoria-comandas/validacion-enviar.mjs
node docs/auditoria-comandas/lectura-y-autorizacion.mjs
docker cp docs/auditoria-comandas/prueba_hallazgos_backend.py rt300-backend-1:/tmp/
docker exec rt300-backend-1 sh -c "cd /app && python -m pytest /tmp/prueba_hallazgos_backend.py -q -p no:cacheprovider --rootdir=/app"
docker cp docs/auditoria-comandas/simular_servicio.py rt300-backend-1:/tmp/
docker exec rt300-backend-1 sh -c "cd /app && PYTHONPATH=/app python /tmp/simular_servicio.py"
node docs/auditoria-comandas/registro-real.mjs
```

Los dos primeros solo leen o se rechazan antes de escribir. El tercero usa datos simulados. `registro-real.mjs` y `simular_servicio.py` **sí escriben** en `rttmp`: úselos solo con autorización y borre después sus filas (la consulta SQL que imprime el primero sirve para ver el rango).
