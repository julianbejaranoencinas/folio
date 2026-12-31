# Folio — Finanzas Personales

Aplicación Android de finanzas personales **100% offline-first**, minimalista y con estética de **papel / hoja contable**, construida con **React Native + Expo (TypeScript)** y compilada en la nube con **GitHub Actions**.

## Características principales

- **Diseño "Paper" (Papel y tinta)**:
  - Modo claro en papel cálido (`#F8F5EE` / `#FAF9F6`), tinta `#1F1F1F`, bordes finos y mucho espacio en blanco.
  - Modo oscuro en papel carbón suave (`#181818`).
  - Tipografía editorial y montos alineados a la derecha en fuente monoespaciada (`tabular-nums`).
  - Divisores de línea fina tipo hoja contable y acentos apagados (sin degradados ni estilo neón).
- **100% local (`expo-sqlite`)**:
  - Tus datos financieros viven exclusivamente en tu dispositivo.
  - Exportación e importación de respaldo completo en **JSON**.
  - Exportación de movimientos en **CSV**.
- **Multi-moneda con BOB y monedas de Latinoamérica**:
  - Selección de moneda principal al iniciar (incluye **BOB — Boliviano**, USD, EUR, ARS, BRL, CLP, COP, MXN, PEN, UYU, PYG y más).
  - Actualización automática de tasas de cambio desde API gratuita cuando hay internet, con caché local para uso offline y opción de **tasa manual**.
- **Módulos completos**:
  - Cuentas múltiples (efectivo, banco, débito, crédito, billetera) y **transferencias** (incluso entre distintas monedas).
  - **Entrada ultrarrápida** con teclado numérico integrado, calculadora básica (`+ - × ÷`), categorías frecuentes y plantillas.
  - **Presupuestos mensuales** por categoría con alertas al **80%** y **100%**.
  - **Metas de ahorro** con progreso visual y aportes desde tus cuentas.
  - **Gastos/ingresos recurrentes y suscripciones** con recordatorios locales configurables.
- **Análisis y gráficos SVG**:
  - Flujo de caja mensual (ingresos vs. gastos vs. balance neto).
  - Desglose por categoría (donut + barras con % y comparativa vs. mes anterior).
  - Evolución del patrimonio neto (`3M`, `6M`, `1A`, `Todo`).
  - Mapa de calor diario de gastos (calendario).
- **Seguridad y privacidad**:
  - Bloqueo opcional con biometría/PIN (`expo-local-authentication`).
  - Modo discreto (botón de ojo para ocultar saldos), activable y desactivable.

## Compilar el APK en la nube (GitHub Actions)

No necesitas Android Studio ni SDKs locales.

1. Cada `push` a `main` (o ejecución manual desde **Actions → Compilar APK Android (Folio) → Run workflow**) compila automáticamente el APK Release standalone.
2. Al finalizar, entra a la ejecución del workflow y descarga el artifact **`Folio-Android-APK`**.
3. Instala `Folio-v1.0.0.apk` en tu teléfono Android.

## Licencia

MIT
