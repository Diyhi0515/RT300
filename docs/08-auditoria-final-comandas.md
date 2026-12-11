# 08 · Auditoría final del proceso de comanda (tercera vuelta)

Fecha: 2026-12-10 · Revisa las correcciones de los 16 hallazgos que seguían abiertos en el [informe 07](07-auditoria-profunda-comandas.md) y busca fallos nuevos.
Scripts para repetir las pruebas: [`auditoria-comandas/`](auditoria-comandas/) (ver su `LEEME.md`).
Sigue la serie: [06](06-auditoria-comandas.md) (primera auditoría) y [07](07-auditoria-profunda-comandas.md) (segunda).

## 1. Resumen

De los 16 hallazgos abiertos al empezar el día (15 de las dos primeras auditorías y N-11), **5 quedaron corregidos del todo**, **3 mitigados o corregidos en parte** (B-03, B-04 y B-15), y el resto son decisiones de negocio o informativos.
Esta vuelta encontró **4 hallazgos nuevos**: uno se corrigió y tres quedan abiertos con severidad baja. **No quedan hallazgos de severidad Alta.**

| Estado | Cuáles |
|---|---|
| Corregidos | B-02 (reimprimir sin clave), F-05 y F-06 (pantallas pequeñas), F-08 (cuenta liquidada), O-01 (`rt-axon-db` sin reinicio) |
| Mitigados o en parte | B-03 (clave adivinable: ahora hay bloqueo por autorizador, pero el hash heredado sigue siendo débil), B-04 (el autorizador ya no puede ser quien pide; falta exigir un rol), B-15 (se limpian los rechazos; los intentos inciertos dejan filas, ver A-03) |
| Decisión de negocio | B-08 (productos a Bs 0), F-04 (textos e insumos sin pantalla), F-07 (toque sobre la tarjeta suma una unidad) |
| Informativos | F-09, F-10, F-11, O-02, N-11 |
| Nuevos | **A-01** corregido; **A-02**, **A-03** y **A-04** abiertos (baja) |

Verificación: backend 327 pruebas pasan (13 omitidas) y `ruff` limpio; frontend 160 de 160 pruebas, `tsc` y `eslint` sin errores. Todo lo que cambia el comportamiento se repitió **en vivo**.

## 2. Entorno y método

- Mismo entorno que el informe 07: backend en Docker (`rt300-backend-1`), base `rt-axon-db` (`tbpos_new`), servicio de comandas simulado (`GATEWAY_MODE=fake`).
- Para provocar fallas del servicio se usó `servidor-controlable.py` en un contenedor aparte (`rt300-auditoria`, puerto 5001) con un volumen de datos propio. El frontend se probó con Vite apuntando a ese puerto.
- Pantallas medidas en el navegador integrado a 390×844, 768×1024, 834×1112, 975×440, 1024×768 y 1280×800.
- Datos de prueba: filas 312861 a 312878 de `rttmp` (34 filas). Se borraron por rango exacto tras comprobar que solo contenían los productos de prueba; la tabla volvió a 2 463 089 filas, máxima transacción 312828. El contador `rtsrl` quedó en 312879. Se apagó y encendió `rt-axon-db` dos veces.
- Se detuvo todo lo levantado (dos Vite, el contenedor y el volumen de la prueba).

## 3. Estado de los 16 hallazgos que seguían abiertos

| Id | Antes | Ahora | Qué se hizo y cómo se comprobó |
|---|---|---|---|
| B-02 | Alta | **Corregido** | Reimprimir exige `cont` (clave del autorizador) igual que eliminar. En vivo: sin clave → 422; con la clave correcta de otra persona → 200 |
| B-03 | Alta | **Mitigado** | Cinco claves incorrectas en 15 minutos bloquean al autorizador (`429 AUTORIZADOR_BLOQUEADO`), sin importar la IP ni quién pide; una clave correcta reinicia la cuenta. En vivo: intentos 1 a 5 → 403, intento 6 y clave correcta después → 429. **No se cambió el hash**: está en `adusr` y lo comparte el sistema anterior |
| B-04 | Media | **Corregido en parte** | El autorizador debe ser otra persona (`403 AUTORIZADOR_IGUAL`, en vivo con reimprimir y eliminar). Falta exigir un rol de supervisión: depende del mapeo de roles |
| B-08 | Baja | **Decisión de negocio** | Un producto a Bs 0 se sigue registrando (en vivo, 201). Las pruebas del propio equipo cubren el precio 0 como válido; no se cambió |
| B-15 | Media | **Corregido en parte** | Si el servicio rechaza, se borran las filas de `rttmp` de esa transacción (en vivo: la 312862 ya no existe). Siguen las de un resultado incierto, a propósito, porque se necesitan para verificar (ver A-03) |
| F-04 | Media | **Decisión de negocio** | Es una función nueva (textos e insumos en pantalla), no un defecto; falta confirmar si cocina la exige |
| F-05 | Baja | **Corregido** | En apaisado bajo se oculta el título de la categoría. Lista de productos de 186 px a 234 px (975×440) |
| F-06 | Baja | **Corregido** | Los márgenes calculados de la pantalla no sumaban lo real (cabecera 105 px, pie 96 px). Sin desplazamiento de página a 768×1024, 834×1112, 1024×768 y 1280×800 |
| F-07 | Baja | **Aceptado** | Tocar la tarjeta suma una unidad a propósito (agilidad en salón). El teclado ya funciona con el botón `+` |
| F-08 | Baja | **Corregido** | Abrir `/pedidos/comanda/<mesa>/<cuenta>` de una cuenta liquidada vuelve a Pedidos |
| F-09, F-10 | Info | Sin cambio | Borrador de 100 productos de 19,6 KB; el aviso cuenta unidades |
| F-11 | Info | Sin cambio necesario | Se probó un texto fijo por código y **se retiró**: ocultaba el motivo concreto que da el servidor («Cuenta bloqueada en el servicio», «XXX no es un extra disponible…») |
| O-01 | Media | **Corregido** | `docker update --restart unless-stopped rt-axon-db`. El archivo `docker-compose.yml` de `RT-AXON` está fuera de este repositorio y debe reflejarlo |
| O-02 | Info | Sin cambio | El frontend solo corre cuando se levanta |
| N-11 | Info | Sin cambio | 360 consultas en 12,7 s: 300 pasaron y 60 recibieron 429 (límite de 300 por minuto por IP). Se ajusta con `RATE_LIMIT_DEFAULT` |

## 4. Lo que se repitió en vivo y funciona

| Prueba | Resultado |
|---|---|
| Idempotencia: mismo envío, mismo resultado; otro contenido → 409 `INTENTO_DISTINTO`; seis envíos paralelos → un 201 y cinco 409 | Correcto |
| Envío sin `Idempotency-Key` o con clave inválida (5 variantes) | 422 en todas |
| Servicio caído → 502 y el intento queda `sin_confirmar` | Correcto (resultado incierto) |
| Servicio que rechaza → 400 `COMANDA_RECHAZADA` y **el mismo intento se puede repetir** | Corregido (N-01) |
| Descartar el intento desde la pantalla | El aviso desaparece y Registrar vuelve a estar activo |
| Base apagada: usuarios, mesas, platos y enviar | 503 `BASE_DE_DATOS_NO_DISPONIBLE` en todas (antes 500) |
| Base apagada con clave y luego encendida | El reintento con la misma clave crea la comanda (nada se había enviado) |
| Carpeta de datos sin escritura | 503 `ALMACEN_LOCAL_NO_DISPONIBLE`; `/health` informa `datos: false` y `degraded` |
| Trece ingresos correctos de `GP8` en 70 s | Todos 200 (antes el undécimo daba 429). Un usuario inexistente sigue bloqueándose a los 10 fallos |
| 31 envíos inválidos y cuerpos rotos | Todos rechazados con el código esperado |
| Precios por cuenta, `precio_visto`, reintento deshabilitado | Sin cambios |

## 5. Hallazgos nuevos

### A-01 · Media · CORREGIDO · En una tablet vertical la cabecera de la comanda se encimaba con la categoría
- **Dónde:** `ComandaPage.tsx`, bloque de etiquetas (`Local` y `Mesa`) visible desde 768 px.
- **Qué pasaba:** a 768×1024 las etiquetas dejaban sin ancho al título «Nueva comanda», que partía en tres líneas y se montaba sobre el título de la categoría.
- **Corrección:** las etiquetas se muestran desde 1024 px (la mesa ya aparece bajo el título). Comprobado a 768 px.

### A-02 · Baja · Abierto · El bloqueo por autorizador puede usarse para negar el servicio
- Cualquiera con una sesión puede escribir cinco claves malas con el usuario de un supervisor y dejarlo sin poder autorizar durante 15 minutos. Es el precio de frenar el adivinado de claves mientras el hash siga siendo débil.
- **Recomendación:** sustituir el hash heredado por uno fuerte en una tabla propia y entonces ampliar el límite; mientras tanto, avisar a los supervisores y conservar la ventana corta.

### A-03 · Baja · Abierto · Un intento incierto o descartado deja filas en `rttmp`
- Si el resultado es incierto (servicio caído) las filas quedan, a propósito. Si luego se pulsa **Descartar intento**, el servidor borra el registro del intento pero **no** esas filas (en la prueba, 312861 y 312864).
- **Impacto:** filas de trabajo sin procesar; no afectan a la mesa porque el servicio nunca las tomó.
- **Recomendación:** limpiarlas con un trabajo periódico, o al descartar, solo si el servicio confirma que no las recibió.

### A-04 · Baja · Abierto · Límite de ingreso por IP de 10 por minuto
- `RATE_LIMIT_LOGIN_IP` (10/minute) cuenta por IP y todo el club sale por una. Con el turno entrando a la vez puede dar 429. Ya estaba configurado así; se deja constancia.
- **Recomendación:** subirlo con la variable de entorno en horas pico.

## 6. Lo que funciona bien

- Todo el flujo de registro, con y sin fallas del servicio, se recupera sin intervención de sistemas.
- Los errores de infraestructura (base, carpeta local) se informan como 503 con un mensaje claro y no como «error interno».
- Las pantallas medidas no tienen desplazamiento horizontal ni de página en los tamaños probados.

## 7. Limitaciones

- El servicio de comandas es el simulado; el comportamiento con el SOAP real (tiempos, respuestas parciales) no se pudo probar.
- No hay un mapeo de roles, así que «ser supervisor» no se verifica (B-04).
- La prueba de pantallas fue en el navegador integrado con emulación de tamaño, no en dispositivos físicos.
- El contador `rtsrl` de la base de desarrollo quedó adelantado (312879).
