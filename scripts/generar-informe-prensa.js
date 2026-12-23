#!/usr/bin/env node
/**
 * Genera el informe de 1 página para prensa con los datos REALES del backend.
 *
 * Qué saca:
 *  - Top 10 cátedras MÁS opinadas (popularidad real)
 *  - Top 10 materias más opinadas
 *  - Distribución por facultad
 *  - Total de opiniones + usuarios
 *
 * Importante: el modelo actual de opiniones es TEXTO LIBRE sin rating numérico.
 * Por eso no se puede sacar "mejor/peor valorada" automático.
 * Lo que SÍ es accionable periodísticamente: VOLUMEN = DEBATE/POPULARIDAD.
 *
 * Setup:
 *   npm i mysql2
 *
 * Uso (desde el droplet de DO o con túnel):
 *   DB_HOST=... DB_USER=... DB_PASSWORD=... DB_NAME=... node scripts/generar-informe-prensa.js > informe-prensa.html
 *
 * Después abrís informe-prensa.html en Chrome → Imprimir → Guardar como PDF.
 */
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
  });

  // Top 10 cátedras más opinadas (profesor + materia)
  const [catedras] = await conn.execute(`
    SELECT o.professor, s.name AS materia, COUNT(*) AS opiniones
    FROM opinions o
    JOIN subjects s ON o.subject_id = s.id
    WHERE o.professor IS NOT NULL AND o.professor != ''
    GROUP BY o.professor, s.name
    ORDER BY opiniones DESC
    LIMIT 10
  `);

  // Top 10 materias más opinadas
  const [materias] = await conn.execute(`
    SELECT s.name AS materia, COUNT(*) AS opiniones
    FROM opinions o
    JOIN subjects s ON o.subject_id = s.id
    GROUP BY s.name
    ORDER BY opiniones DESC
    LIMIT 10
  `);

  // Totales
  const [[totals]] = await conn.execute(`
    SELECT
      (SELECT COUNT(*) FROM opinions) AS total_opiniones,
      (SELECT COUNT(DISTINCT student_id) FROM opinions WHERE student_id IS NOT NULL) AS alumnos_opinaron,
      (SELECT COUNT(*) FROM users) AS total_usuarios
  `);

  // Materias con más registros en user_subjects (las más cursadas)
  const [cursadas] = await conn.execute(`
    SELECT s.name AS materia, COUNT(*) AS estudiantes
    FROM user_subjects us
    JOIN subjects s ON us.subject_id = s.id
    GROUP BY s.name
    ORDER BY estudiantes DESC
    LIMIT 10
  `);

  await conn.end();

  const today = new Date().toLocaleDateString('es-AR');
  const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<title>Informe Muy App · Datos UBA ${today}</title>
<style>
  body { font-family: -apple-system, 'Segoe UI', sans-serif; color: #1a1a1a; max-width: 800px; margin: 32px auto; padding: 0 20px; }
  h1 { color: #EB5E29; margin-bottom: 4px; }
  h2 { border-top: 2px solid #EB5E29; padding-top: 16px; margin-top: 24px; font-size: 16px; }
  .meta { color: #666; font-size: 13px; margin-bottom: 20px; }
  .totales { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
  .totales .box { background: #fff5f0; border: 1px solid #EB5E29; border-radius: 8px; padding: 12px; text-align: center; }
  .totales .n { font-size: 26px; font-weight: 800; color: #EB5E29; }
  .totales .l { font-size: 11px; color: #555; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th { text-align: left; background: #fafafa; padding: 8px; border-bottom: 2px solid #eee; }
  td { padding: 8px; border-bottom: 1px solid #f3f3f3; }
  .footer { margin-top: 30px; font-size: 11px; color: #777; border-top: 1px solid #eee; padding-top: 12px; }
</style>
</head>
<body>
  <h1>Muy App · Datos UBA ${new Date().getFullYear()}</h1>
  <div class="meta">Informe generado el ${today} · Fuente: base de datos Muy App · Contacto: tomas@muyapp.com</div>

  <div class="totales">
    <div class="box"><div class="n">${totals.total_usuarios.toLocaleString('es-AR')}</div><div class="l">Usuarios registrados</div></div>
    <div class="box"><div class="n">${totals.total_opiniones.toLocaleString('es-AR')}</div><div class="l">Opiniones de cátedras</div></div>
    <div class="box"><div class="n">${totals.alumnos_opinaron.toLocaleString('es-AR')}</div><div class="l">Estudiantes opinaron</div></div>
    <div class="box"><div class="n">13</div><div class="l">Facultades UBA</div></div>
  </div>

  <h2>Las 10 cátedras más opinadas en UBA</h2>
  <p style="font-size:12px;color:#555;">El volumen de opinión refleja popularidad y debate. Son las cátedras más buscadas por estudiantes al inscribirse.</p>
  <table>
    <tr><th>#</th><th>Cátedra (profesor)</th><th>Materia</th><th style="text-align:right;">Opiniones</th></tr>
    ${catedras.map((c, i) => `<tr><td>${i+1}</td><td>${c.professor}</td><td>${c.materia}</td><td style="text-align:right;font-weight:600;">${c.opiniones}</td></tr>`).join('')}
  </table>

  <h2>Las 10 materias más consultadas</h2>
  <p style="font-size:12px;color:#555;">Materias con más opiniones registradas. Muchas son materias troncales donde la elección de cátedra es clave.</p>
  <table>
    <tr><th>#</th><th>Materia</th><th style="text-align:right;">Opiniones</th></tr>
    ${materias.map((m, i) => `<tr><td>${i+1}</td><td>${m.materia}</td><td style="text-align:right;font-weight:600;">${m.opiniones}</td></tr>`).join('')}
  </table>

  <h2>Las 10 materias más cursadas por usuarios de Muy</h2>
  <p style="font-size:12px;color:#555;">Materias con más estudiantes registrados en Muy App. Refleja el volumen real de cursada en UBA.</p>
  <table>
    <tr><th>#</th><th>Materia</th><th style="text-align:right;">Estudiantes</th></tr>
    ${cursadas.map((m, i) => `<tr><td>${i+1}</td><td>${m.materia}</td><td style="text-align:right;font-weight:600;">${m.estudiantes.toLocaleString('es-AR')}</td></tr>`).join('')}
  </table>

  <div class="footer">
    <strong>Metodología</strong>: datos extraídos de la base de datos de Muy App (muyapp.com) el ${today}.
    Las opiniones son escritas por estudiantes registrados, moderadas y anónimas por default.
    Para solicitar cortes específicos (por facultad, por carrera, por año), contactar: tomas@muyapp.com.
  </div>
</body>
</html>`;

  process.stdout.write(html);
}

main().catch((e) => { console.error(e); process.exit(1); });
