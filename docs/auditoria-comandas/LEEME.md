# Pruebas de la auditoría de comandas

Scripts de las auditorías del 2026-12-10 (informes 06, 07 y 08 en `docs/`). Todos usan `api.mjs` y la variable `BASE` (por defecto `http://127.0.0.1:5000/api/v1`).

| Archivo | Qué prueba | ¿Escribe en la base? |
|---|---|---|
| `validacion-enviar.mjs` | 31 envíos inválidos y cuerpos rotos | No (se rechazan antes) |
| `lectura-y-autorizacion.mjs` | listar, motivos, eliminar y reimprimir con datos falsos | No |
| `precios-y-reintento.mjs` | precios por cuenta, `precio_visto`, reintento deshabilitado | Sí (envíos de prueba) |
| `idempotencia.mjs` | `Idempotency-Key`: repetición, otro contenido, paralelo, claves inválidas | Sí |
| `servicio-simulado.mjs` | servicio caído, que rechaza, con error y lento | Sí |
| `base-apagada.mjs`, `base-apagada-con-clave.mjs` | apaga y enciende `rt-axon-db` | Sí / no |
| `administracion.mjs` | reimprimir sin clave, autoaprobación y bloqueo del autorizador (versión de la auditoría 08) | Sí (filas tipo 91) |
| `carpeta-sin-escritura.mjs` | quita la escritura a `/data/app` del contenedor `rt300-auditoria` | Sí |
| `limite-de-uso.mjs` | 360 consultas seguidas | No |
| `registro-real.mjs`, `simular_servicio.py`, `prueba_hallazgos_backend.py` | de la primera auditoría | Sí / sí / no |

Tras las correcciones de N-01 a N-10 (informe 07, «Seguimiento de las correcciones»), `idempotencia.mjs` y `servicio-simulado.mjs` ya no reproducen el bloqueo: los envíos sin `Idempotency-Key` ahora dan 422 y tras un rechazo la misma clave puede reintentarse.

`servidor-controlable.py` levanta el backend con un servicio de comandas falso cuyo comportamiento se cambia escribiendo en `modo.txt`
(`ok`, `caido`, `rechaza`, `error`, `lento:25`, `lento-caido:25`). Se usó en un contenedor aparte (`rt300-auditoria`, puerto 5001):

```powershell
docker run -d --name rt300-auditoria --add-host host.docker.internal:host-gateway -p 127.0.0.1:5001:5000 `
  --env-file <variables del backend> -e REVOCADOS_DB=/data/app/revocados.sqlite -e PYTHONPATH=/app `
  -v <ruta>\rt300-backend:/app -v <volumen>:/data/app -v <esta carpeta>:/auditoria rt300-backend python /auditoria/servidor-controlable.py
$env:BASE = "http://127.0.0.1:5001/api/v1"; node idempotencia.mjs
```

Los scripts que escriben dejan filas en `rttmp`; se borran con `DELETE FROM rttmp WHERE rttmpntra BETWEEN <primera> AND <última>`
tras comprobar que todas llevan las notas de prueba (`A2-*`, `AUDITORIA*`). El contador `rtsrl` queda adelantado.
