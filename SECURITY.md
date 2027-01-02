# Política de Seguridad — Folio

## Privacidad y almacenamiento de datos

**Folio** está diseñada con un enfoque **100% local (offline-first)** y de **privacidad por diseño**:

- Todos los datos financieros (cuentas, saldos, movimientos, categorías, plantillas, tasas de cambio y ajustes) se almacenan exclusivamente en una base de datos SQLite local en el dispositivo del usuario.
- **No existe backend, servidor propio, analítica, telemetría ni rastreadores.**
- La única comunicación externa opcional es la descarga de tasas de cambio mediante **HTTPS** desde APIs públicas sin autenticación, y no envía ningún dato personal ni financiero del usuario.

## Medidas de seguridad del proyecto

1. **Repositorio público sin datos sensibles**:
   - `.gitignore` bloquea respaldos JSON, bases de datos SQLite, archivos `.env`, llaves de firma (`.jks`, `.keystore`, `.p12`, `.pem`), APKs y configuraciones locales.
   - Se ejecutan controles automáticos de archivos prohibidos en GitHub Actions.
2. **Endurecimiento nativo de Android** (`plugins/withSecurityHardening.js`):
   - `android:allowBackup="false"` para evitar copias de seguridad automáticas no cifradas del dispositivo.
   - `android:usesCleartextTraffic="false"` para bloquear tráfico HTTP sin cifrar y exigir siempre HTTPS.
3. **Prácticas de código seguro**:
   - Consultas SQL 100% parametrizadas en `expo-sqlite` (prevención de inyección SQL).
   - Evaluador matemático seguro para la calculadora integrada (sin `eval()` ni `new Function()`).
   - Validación estricta de esquema al importar respaldos JSON.
   - Modo discreto para ocultar montos en pantalla (botón de ojo en Inicio y Movimientos, y control en Ajustes rápidos). La app no incluye bloqueo con biometría/PIN ni cifrado adicional de la base local.
4. **CI/CD seguro (GitHub Actions)**:
   - Permisos mínimos (`contents: read`) y `persist-credentials: false` en `actions/checkout`.
   - Análisis estático de seguridad con **CodeQL** (JavaScript/TypeScript).
   - Actualizaciones automáticas de dependencias con **Dependabot**.
   - El APK publicado como artifact en GitHub Actions contiene únicamente código de la aplicación, sin datos personales ni claves privadas.

## Reporte de vulnerabilidades

Si encuentras una vulnerabilidad de seguridad, **no abras un issue público** con detalles explotables. Repórtala de forma privada mediante **GitHub → Security → Advisories → Report a vulnerability**.

## Recomendaciones para usuarios

- **Nunca subas** tus archivos de respaldo (`folio-backup-*.json`) ni capturas con datos reales a issues o pull requests de este repositorio.
- Guarda tus respaldos JSON en un lugar privado y seguro.
- Protege el acceso a tu teléfono con el bloqueo del sistema; Folio no tiene bloqueo propio. Si quieres ocultar montos en pantalla, activa el **modo discreto** desde Inicio, Movimientos o **Ajustes rápidos**.
- Si distribuyes un build propio fuera de uso personal, utiliza un **keystore privado** guardado únicamente en **GitHub Secrets** (nunca en el código).
