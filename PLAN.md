# Plan: Mejoras de la auditoría de diseño de Folio

**Objetivo:** corregir los hallazgos F1–F12 de la auditoría de diseño (Atrás de Android, destinos sin contenido, objetivos táctiles, accesibilidad, error de carga, formularios, filtros, límite de 500 movimientos, tipografía, ajustes ocultos y pulido de textos/filas).
**Criterios de éxito:** checklist F1–F12 cerrado o descartado con motivo aquí registrado; `npm run typecheck` en verde en cada fase; checks de PR en verde; build de APK en verde tras cada merge a `main`; pruebas manuales en dispositivo (Atrás, TalkBack, letra grande, uso con una mano).
**Supuestos:** se mantiene la identidad visual de papel; trabajo por rama + PR por fase (merge a `main` solo con checks en verde); no se instala nada nuevo sin aprobación previa; el build de APK sigue publicándose solo al fusionar a `main` (el workflow de prueba previa no forma parte de este plan).
**Riesgos principales:** el manejo global de Atrás puede interferir con el `Modal` de React Native; paginar movimientos puede afectar totales mensuales calculados sobre el subconjunto cargado; TalkBack y escala de letra solo se verifican en dispositivo real.

## Fase 1 — Comportamiento Android básico (Atrás y reintento de carga)

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 1.1 | Añadir `onRequestClose` a los 5 modales que no lo tienen (QuickEntry, Cuenta, Tasas x2, Ajustes rápidos) | — | Manual en dispositivo: Atrás cierra cada hoja; `typecheck` | M | hecho |
| 1.2 | En la carcasa (`App.tsx`): Atrás cierra la hoja abierta; si no hay hoja y la pestaña no es Inicio, vuelve a Inicio | 1.1 | Manual: Atrás desde Plan/Análisis/Registro vuelve a Inicio sin salir de la app | M | hecho |
| 1.3 | Pantalla de error de carga: texto claro + botón «Reintentar» que llama `refreshAll` y limpia `loadError` al recuperarse | — | Manual forzando fallo de carga; `typecheck` | S | hecho |

**Checkpoint:** `typecheck` limpio, checks de PR en verde y checklist manual de Atrás/reintento superada antes de fusionar.

## Fase 2 — Objetivos táctiles y accesibilidad

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 2.1 | Subir objetivos táctiles a mínimo 48dp (botones de cabecera, cierre y pestañas) y chips a 40dp+ de alto, manteniendo el tamaño del glifo | — | Manual con una mano; `typecheck` | M | hecho |
| 2.2 | Etiquetas accesibles, rol y estado seleccionado en controles solo-icono, pestañas, chips y toggle de modo discreto | — | Recorrido con TalkBack: registrar un movimiento entero solo con lector | M | hecho |

**Checkpoint:** recorrido completo con TalkBack (sin memorizar el orden) y uso con una mano sin fallos repetidos.

## Fase 3 — Legibilidad y lenguaje común

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 3.1 | Suelo legible de tipografía en etiquetas (KPI, pestañas, sellos) y filas de movimientos con hasta 2 líneas | 2.1 | Manual con la escala de letra del sistema al máximo: sin recortes en montos | M | hecho |
| 3.2 | Unificar términos: un solo nombre para movimiento en toda la app, sellos `TRASP.`/`MANUAL`/`AUTO` explicados o sustituidos | — | Revisión visual pantalla a pantalla; `typecheck` | S | hecho |

**Checkpoint:** prueba con letra grande superada y glosario de términos aplicado en Inicio, Registro y tasas.

## Fase 4 — Destinos Plan y Análisis (decisión previa obligatoria)

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 4.0 | Decisión del usuario: versión mínima funcional vs. insignia «Pronto» fuera del camino principal | — | Decisión anotada en «Desviaciones» | S | hecho |
| 4.1 | Aplicar la decisión: si «Pronto», insignia en pestañas, filas no pulsables y cambiar la campana del mapa de calor por un glifo de calendario; si «mínima», replanificar esta fase con alcance cerrado antes de codificar | 4.0 | Manual: primera visita sin callejón confuso; `typecheck` | S/M | hecho |

**Checkpoint:** un visitante nuevo entiende en segundos que Plan/Análisis aún no existen o encuentra la versión mínima usable.

## Fase 5 — Formularios, filtros y límite de datos

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 5.1 | Validación en línea junto al campo (monto, cuenta, saldos) y botón Guardar deshabilitado hasta válido en registro rápido, cuenta y onboarding | 2.2 | Manual: casos inválidos muestran error junto al campo, sin alertas genéricas | L | hecho |
| 5.2 | Filtros del Registro: un desplegable «Filtrar» para cuenta/categoría y etiquetas de filtros activos con la cuenta de resultados | 3.1 | Manual: búsqueda + filtros activos visibles y quitables | M | hecho |
| 5.3 | Límite silencioso de 500 movimientos: spike sobre las consultas (totales del mes incluidos) y luego paginación/carga bajo demanda o aviso visible del límite | spike | Manual: buscar un movimiento antiguo o ver el aviso; totales del mes correctos | M/L | hecho |

**Checkpoint:** sin alertas genéricas al guardar, filtros resumidos y límite de datos explícito o eliminado.

## Fase 6 — Ajustes honestos (sin controles fantasma)

| # | Paso | Depende de | Verificación | Tamaño | Estado |
|---|------|------------|--------------|--------|--------|
| 6.1 | Spike: qué campos de ajustes (biometría, notificaciones, alertas de presupuesto) se usan de verdad hoy | — | Lista de campos con/sin uso anotada aquí | S | hecho |
| 6.2 | Según el spike y decisión del usuario: mostrar los controles reales en Ajustes rápidos (incluido modo discreto) o retirar campos y promesas del README | 6.1 | Manual: cada ajuste visible hace exactamente lo que dice | M | hecho |

**Checkpoint:** no queda ningún ajuste visible sin efecto ni ninguna promesa sin control.

## Registro de avance

### Fase 1
- 1.1 `hecho` — `onRequestClose={onClose}` en QuickEntryModal:406, AccountModal:112, RatesModals:33 y 145, PlaceholderTabs:206. Evidencia: `npm run typecheck` → exit 0. Prueba manual en dispositivo pendiente (se hará con el APK de la fase 3).
- 1.2 `hecho` — `BackHandler` en `App.tsx`: con una hoja abierta el `Modal` captura Atrás vía `onRequestClose`; sin hoja y en pestaña distinta de Inicio vuelve a Inicio. Evidencia: `npm run typecheck` → exit 0. Prueba manual pendiente.
- 1.3 `hecho` — `retryLoad` en `AppContext` (recarga y limpia `loadError`; si falla lo vuelve a mostrar) y pantalla de error con texto claro, botón «Reintentar» y detalle técnico atenuado. Evidencia: `npm run typecheck` → exit 0. Prueba manual pendiente.

**Checkpoint Fase 1:** `typecheck` en verde. Prueba manual en dispositivo con APK v1.0.0-b11 superada (Atrás y reintento).

### Fase 2
- 2.1 `hecho` — botones de cabecera/cierre a 48×48 (Home 3, Registro 2, ajustes, cuenta, tasas, categorías, registro rápido); pestaña inferior con `minHeight: 48`, botón + 48×48; teclado del registro, selector de fecha, chips y píldoras con 40–48dp de alto; celdas de icono 48×48. Evidencia: `npm run typecheck` → exit 0; sin botones de 36/38dp en el código. Prueba manual con una mano pendiente en dispositivo.
- 2.2 `hecho` — roles y estados: `Chip` (`role=button`, `selected`), `InkButton` (`role=button`, `disabled`), `LedgerRow` (`role=button` + props opcionales de estado/etiqueta), pestañas `role=tab` con `selected` y etiqueta legible, toggle discreto con `selected` en Inicio y Registro, botones de cierre con etiqueta, teclado del registro con etiquetas (borrar, multiplicar, etc.), selector de tipo `role=tab`, chips de cuenta/categoría con `selected`, checkbox de plantilla (`role=checkbox`, `checked`), campos con `accessibilityLabel`. Evidencia: `npm run typecheck` → exit 0. Prueba con TalkBack pendiente en dispositivo.

**Checkpoint Fase 2:** `typecheck` en verde. Recorrido con TalkBack y prueba con una mano superados en dispositivo con APK v1.0.0-b11.

### Fase 3
- 3.1 `hecho` — todos los `fontSize` por debajo de 11 subidos a 11 (kickers, etiquetas de campo, sellos, pestañas, KPIs, sellos de fecha, tarjetas, botones de cabecera); `LedgerRow` con título y subtítulo hasta 2 líneas; nombres de cuenta/plantilla y vistas previas a 2 líneas; `AmountText` con `numberOfLines={1}`, `adjustsFontSizeToFit` y columna derecha limitada al 48% para que ningún monto se recorte al subir la letra del sistema; `LedgerTabBar` ajusta la etiqueta si no cabe. Evidencia: `npm run typecheck` → exit 0; sin `fontSize` < 11 en pantallas/componentes. Prueba manual con letra máxima pendiente en dispositivo.
- 3.2 `hecho` — «movimiento» como único término: pestaña «Registro» → «Movimientos», «Últimos apuntes» → «Últimos movimientos», «Sin registros aún» → «Sin movimientos aún», «Aún no hay apuntes» → «Aún no hay movimientos», «Registrar primer apunte» → «Registrar primer movimiento», plantilla «Apunte rápido» → «Movimiento rápido», «Cerrar registro» → «Cerrar movimiento», sección de onboarding «Registro de monedas» → «Elige tu moneda». Sellos: `TRASP.` → `TRANSFERENCIA`; tasas `MANUAL`/`AUTO` → `FIJA`/`AUTO` con subtítulo explícito «Tasa fija»/«Tasa automática» en Inicio y tablero; mensajes de sincronización «manuales» → «fijas». Evidencia: `npm run typecheck` → exit 0; búsqueda sin «apunte»/`TRASP.`/`MANUAL` en textos visibles. Revisión visual pendiente en dispositivo.

**Checkpoint Fase 3:** `typecheck` en verde. Prueba manual con letra grande y revisión visual de textos superadas en dispositivo con APK v1.0.0-b11.

### Fase 4
- 4.0 `hecho` — Decisión del usuario (2027-01-02): opción **A**, insignia «Pronto» para Plan y Análisis. Anotada en «Desviaciones».
- 4.1 `hecho` — `LedgerTabBar`: insignia «Pronto» bajo las pestañas Plan y Análisis (y etiqueta accesible «Plan, próximamente» / «Análisis, próximamente»). `PlaceholderTabs`: encabezado de sección «Pronto» con subtítulo «Esta sección aún no está disponible. Esto es una vista previa.» en Plan y Análisis; filas de vista previa sin `onPress` (0 elementos pulsables verificados); icono de campana del mapa de calor sustituido por `Calendar`. Evidencia: `npm run typecheck` → exit 0. Prueba manual en dispositivo pendiente (APK de la fase 4).

**Checkpoint Fase 4:** `typecheck` en verde. Prueba visual en dispositivo pendiente con el APK de la fase 4 (build cancelada por el usuario; se verificará con el APK final).

### Fase 5
- 5.1 `hecho` — Validación en línea y botón deshabilitado en los tres formularios:
  - `QuickEntryModal`: errores junto al monto («Ingresa un monto mayor a cero.» / «Completa la operación para obtener un monto.»), cuenta («No hay cuentas activas…»), cuenta destino (falta segunda cuenta o destino igual al origen) y monto de destino en transferencias multidivisa; `Guardar`/`Actualizar` deshabilitado hasta que todo es válido; se eliminaron las alertas genéricas de validación.
  - `AccountModal`: error junto a nombre y saldo inicial, bordes en color de error, `Guardar` deshabilitado hasta válido; sin alertas de validación.
  - `OnboardingScreen`: error junto a nombre y saldo inicial, `Comenzar` deshabilitado hasta válido; sin alertas de validación.
  - Se conservan solo alertas de confirmación (eliminar/archivar) y de error inesperado de guardado.
  - Evidencia: `npm run typecheck` → exit 0; `Alert.alert` restantes revisadas (solo confirmaciones/errores de guardado).
- 5.2 `hecho` — `TransactionsScreen`: chips de tipo siempre visibles; desplegable «Filtrar (N)» con cuentas y categorías; etiquetas de filtros activos quitables (tipo, cuenta, categoría) y «Limpiar filtros»; contador de cabecera «X DE Y MOVIMIENTOS» con filtros activos; al cambiar el tipo se limpia la categoría si deja de ser compatible. Evidencia: `npm run typecheck` → exit 0.
- 5.3 `hecho` — Spike: `refreshAll` cargaba solo 500 movimientos y `HomeScreen` calculaba los totales del mes sobre ese subconjunto (se perdían los antiguos y, con >500 en el mes, el total podía quedar corto). Solución:
  - `repository.ts`: `listTransactions` acepta `offset` paginado (tope 10.000 por consulta) y se añaden `countTransactions()` y `listTransactionsForMonth(month)` (sin tope, solo el mes).
  - `AppContext`: `transactionsTotal`, `monthTransactions` (mes completo desde la base) y `loadMoreTransactions()` que añade la siguiente página de 500 sin duplicados; se conserva lo cargado tras guardar/editar.
  - `HomeScreen`: los KPI del mes usan `monthTransactions` (totales correctos aunque haya más de 500 movimientos).
  - `TransactionsScreen`: pie «Mostrando X de Y movimientos» con botón «Cargar movimientos anteriores» y aviso de que los filtros se aplican solo a lo cargado; error en línea si falla la carga.
  - Evidencia: `npm run typecheck` → exit 0.

**Checkpoint Fase 5:** `typecheck` en verde. Prueba manual pendiente en dispositivo (APK final): errores junto al campo, filtros plegados/etiquetas activas, buscar un movimiento antiguo con «Cargar más» y totales del mes.

### Fase 6
- 6.1 `hecho` — Spike de ajustes:
  - **En uso**: `themeMode` (selector en Ajustes rápidos y botón sol/luna en Inicio), `discreetMode` (botón de ojo en Inicio y Movimientos; `toggleDiscreet`), `baseCurrency`, `onboardingDone` y `lastRatesSync`.
  - **Guardados sin uso real**: `biometricEnabled`, `notificationsEnabled`, `budgetAlertsEnabled` (solo se leen/escriben en repositorio y respaldos; ningún control ni código los usa). No hay presupuestos, metas, suscripciones, notificaciones ni CSV en la app.
  - Promesas falsas detectadas en `README.md` (CSV, presupuestos con alertas, metas, recurrentes/suscripciones, gráficos, biometría) y en `SECURITY.md` (datos de presupuestos/metas/suscripciones, biometría/PIN, CSV).
- 6.2 `hecho` — Decisión del usuario: opción honesta.
  - `QuickSettingsModal` (`PlaceholderTabs.tsx`): nueva tarjeta **Privacidad** con interruptor real de **Modo discreto** (`Switch`, rol accesible, sincronizado con `settings.discreetMode`/`toggleDiscreet`), que hace lo mismo que el botón de ojo.
  - Los campos `biometricEnabled`, `notificationsEnabled` y `budgetAlertsEnabled` se conservan solo como datos internos para compatibilidad con respaldos antiguos; no se muestran controles ni se promete nada.
  - `README.md`: reescrito a «Características actuales» reales (sin CSV, presupuestos, metas, suscripciones, gráficos ni biometría) y sección «Próximamente» para Plan/Análisis.
  - `SECURITY.md`: corregidos los datos almacenados y la sección de privacidad/seguridad (solo modo discreto; sin biometría/PIN ni cifrado adicional; recomendación de usar el bloqueo del teléfono); eliminada la instrucción de activar bloqueo biométrico en «Ajustes → Seguridad».
  - Evidencia: `npm run typecheck` → exit 0; búsqueda de promesas falsas en README/SECURITY sin coincidencias.
  - Prueba manual en dispositivo pendiente (APK final): activar/desactivar modo discreto desde Ajustes rápidos y verificar que se refleja en Inicio/Movimientos.

**Checkpoint Fase 6:** `typecheck` en verde. Prueba manual pendiente con el APK final: cada ajuste visible hace exactamente lo que dice y ninguna promesa del README/SECURITY queda sin control.

## Desviaciones

- 2027-01-02 — Por indicación del usuario no se compila hasta la fase 3. Las fases 1–3 se acumulan en la rama `fix/auditoria-fases-1-3` (PR en borrador, sin fusionar a `main`) y el build/Release se hará al cerrar la fase 3.
- 2027-01-02 — Decisión del usuario para la fase 4 (paso 4.0): **opción A**, mostrar plan y análisis como «Pronto» en lugar de construir una versión mínima funcional.
- 2027-01-02 — El usuario cancela la compilación del APK de la fase 4 tras el merge (run `53329740561` cancelado; no se publicó Release nueva; la última sigue siendo v1.0.0-b11). Indicación: las fases 4–6 se compilarán al final de todo, con autorización expresa. La fase 5 se deja en rama + PR sin fusionar a `main` para no disparar el build automático.
- 2027-01-02 — La fase 6 se trabaja en la rama `fix/fase-6-ajustes-honestos`, apilada sobre `fix/fase-5-formularios-filtros-datos`, para no fusionar nada a `main` ni disparar la compilación antes de la autorización final.
- 2027-01-02 — Fase 6 (paso 6.2), decisión del usuario: opción honesta — mostrar solo controles reales (modo discreto) y retirar promesas falsas de README/SECURITY; no se construyen biometría, notificaciones ni presupuestos en esta fase.
