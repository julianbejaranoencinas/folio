# Folio — Finanzas Personales

Aplicación Android de finanzas personales **100% offline-first**, minimalista y con estética de **papel / hoja contable**, construida con **React Native + Expo (TypeScript)** y compilada en la nube con **GitHub Actions**.

## Características actuales

- **Diseño "Paper" (Papel y tinta)**:
  - Modo claro en papel cálido (`#F8F5EE` / `#FAF9F6`), tinta `#1F1F1F`, bordes finos y mucho espacio en blanco.
  - Modo oscuro en papel carbón suave (`#181818`).
  - Tipografía editorial y montos alineados a la derecha en fuente monoespaciada (`tabular-nums`).
  - Divisores de línea fina tipo hoja contable y acentos apagados (sin degradados ni estilo neón).
- **100% local (`expo-sqlite`)**:
  - Tus datos financieros viven exclusivamente en tu dispositivo.
  - Exportación e importación de respaldo completo en **JSON**.
- **Multi-moneda con BOB y monedas de Latinoamérica**:
  - Selección de moneda principal al iniciar (incluye **BOB — Boliviano**, USD, EUR, ARS, BRL, CLP, COP, MXN, PEN, UYU, PYG y más).
  - Actualización automática de tasas de cambio desde API gratuita cuando hay internet, con caché local para uso offline y opción de **tasa fija**.
- **Cuentas y movimientos**:
  - Cuentas múltiples (efectivo, banco, débito, crédito, billetera) y **transferencias** (incluso entre distintas monedas).
  - **Entrada ultrarrápida** con teclado numérico integrado, calculadora básica (`+ - × ÷`), categorías frecuentes y plantillas.
  - Historial de movimientos con búsqueda, filtros por tipo, cuenta y categoría, y carga por páginas.
  - Resumen de ingresos, gastos y balance del mes en Inicio, además del patrimonio consolidado.
- **Seguridad y privacidad**:
  - Sin backend, servidor propio, analítica, telemetría ni rastreadores.
  - **Modo discreto** para ocultar montos en pantalla: botón de ojo en Inicio y Movimientos, y control en Ajustes rápidos.
  - No incluye bloqueo con biometría/PIN ni cifrado adicional de la base de datos local; protege el acceso con el bloqueo de tu teléfono.

## Próximamente (aún no disponible)

Las pestañas **Plan** y **Análisis** están marcadas como «Pronto» dentro de la app. Todavía no ofrecen presupuestos, metas de ahorro, gastos recurrentes, suscripciones ni gráficos.

## Compilar el APK en la nube (GitHub Actions)

No necesitas Android Studio ni SDKs locales.

1. Cada `push` a `main` (o ejecución manual desde **Actions → Compilar APK Android (Folio) → Run workflow**) compila automáticamente el APK Release standalone.
2. Al finalizar, entra a la ejecución del workflow y descarga el artifact **`Folio-Android-APK`**.
3. Instala `Folio-v1.0.0.apk` en tu teléfono Android.

## Licencia

MIT
