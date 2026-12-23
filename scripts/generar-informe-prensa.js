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

  // Distribución de usuarios por facultad (contexto metodológico)
  const [facultades] = await conn.execute(`
    SELECT f.name AS facultad, COUNT(DISTINCT u.id) AS usuarios
    FROM users u
    JOIN careers c ON u.career_id = c.id
    JOIN faculties f ON c.faculty_id = f.id
    GROUP BY f.name
    ORDER BY usuarios DESC
  `);

  // Top 5 cátedras MÁS opinadas POR FACULTAD (segmentado para no sesgar)
  const [catedrasPorFac] = await conn.execute(`
    SELECT f.name AS facultad, o.professor, s.name AS materia, COUNT(*) AS opiniones,
           ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COUNT(*) DESC) AS rn
    FROM opinions o
    JOIN subjects s ON o.subject_id = s.id
    JOIN careers c ON s.career_id = c.id
    JOIN faculties f ON c.faculty_id = f.id
    WHERE o.professor IS NOT NULL AND o.professor != ''
    GROUP BY f.id, f.name, o.professor, s.name
    HAVING rn <= 5
    ORDER BY f.name, opiniones DESC
  `);

  // Top 5 materias más opinadas POR FACULTAD
  const [materiasPorFac] = await conn.execute(`
    SELECT facultad, materia, opiniones FROM (
      SELECT f.name AS facultad, s.name AS materia, COUNT(*) AS opiniones,
             ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COUNT(*) DESC) AS rn
      FROM opinions o
      JOIN subjects s ON o.subject_id = s.id
      JOIN careers c ON s.career_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      GROUP BY f.id, f.name, s.id, s.name
    ) t
    WHERE rn <= 5
    ORDER BY facultad, opiniones DESC
  `);

  // Totales
  const [[totals]] = await conn.execute(`
    SELECT
      (SELECT COUNT(*) FROM opinions) AS total_opiniones,
      (SELECT COUNT(DISTINCT student_id) FROM opinions WHERE student_id IS NOT NULL) AS alumnos_opinaron,
      (SELECT COUNT(*) FROM users) AS total_usuarios
  `);

  await conn.end();

  // Agrupar por facultad para el render
  const catedrasAgrupadas = {};
  for (const r of catedrasPorFac) {
    if (!catedrasAgrupadas[r.facultad]) catedrasAgrupadas[r.facultad] = [];
    catedrasAgrupadas[r.facultad].push(r);
  }
  const materiasAgrupadas = {};
  for (const r of materiasPorFac) {
    if (!materiasAgrupadas[r.facultad]) materiasAgrupadas[r.facultad] = [];
    materiasAgrupadas[r.facultad].push(r);
  }

  const today = new Date().toLocaleDateString('es-AR');
  const totalFacultadUsuarios = facultades.reduce((a, f) => a + Number(f.usuarios), 0);

  const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<title>Informe Muy App · Datos UBA ${today}</title>
<style>
  body { font-family: -apple-system, 'Segoe UI', sans-serif; color: #1a1a1a; max-width: 820px; margin: 32px auto; padding: 0 20px; }
  h1 { color: #EB5E29; margin-bottom: 4px; }
  h2 { border-top: 2px solid #EB5E29; padding-top: 16px; margin-top: 24px; font-size: 16px; }
  h3 { font-size: 14px; margin-top: 14px; margin-bottom: 4px; color: #333; }
  .meta { color: #666; font-size: 13px; margin-bottom: 20px; }
  .totales { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
  .totales .box { background: #fff5f0; border: 1px solid #EB5E29; border-radius: 8px; padding: 12px; text-align: center; }
  .totales .n { font-size: 26px; font-weight: 800; color: #EB5E29; }
  .totales .l { font-size: 11px; color: #555; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
  th { text-align: left; background: #fafafa; padding: 6px 8px; border-bottom: 2px solid #eee; font-size: 11px; }
  td { padding: 6px 8px; border-bottom: 1px solid #f3f3f3; }
  .fac-block { break-inside: avoid; margin-top: 12px; }
  .nota { background: #fff8e1; border: 1px solid #f5d678; border-radius: 8px; padding: 10px 14px; font-size: 12px; margin: 16px 0; color: #5c4d10; }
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

  <div class="nota">
    <strong>Nota metodológica</strong>: Muy App nació en FADU-UBA en 2021 y se extendió al resto de las facultades en los últimos años.
    Por eso la base de usuarios tiene mayor concentración en FADU. Los rankings que siguen se presentan <strong>segmentados por facultad</strong>
    para reflejar lo que efectivamente opinan los estudiantes de cada una, sin agregarlos en un ranking "UBA" que estaría sesgado.
  </div>

  <h2>Distribución de usuarios por facultad</h2>
  <table>
    <tr><th>#</th><th>Facultad</th><th style="text-align:right;">Usuarios</th><th style="text-align:right;">% del total</th></tr>
    ${facultades.map((f, i) => `<tr><td>${i+1}</td><td>${f.facultad}</td><td style="text-align:right;font-weight:600;">${Number(f.usuarios).toLocaleString('es-AR')}</td><td style="text-align:right;color:#666;">${totalFacultadUsuarios > 0 ? ((Number(f.usuarios) / totalFacultadUsuarios) * 100).toFixed(1) : '0'}%</td></tr>`).join('')}
  </table>

  <h2>Cátedras más consultadas, por facultad</h2>
  <p style="font-size:12px;color:#555;">Ranking de las cátedras con mayor volumen de opiniones en cada facultad. El volumen refleja interés y debate del alumnado.</p>
  ${Object.keys(catedrasAgrupadas).sort().map((fac) => `
    <div class="fac-block">
      <h3>${fac}</h3>
      <table>
        <tr><th>#</th><th>Profesor/a</th><th>Materia</th><th style="text-align:right;">Opiniones</th></tr>
        ${catedrasAgrupadas[fac].map((c, i) => `<tr><td>${i+1}</td><td>${c.professor}</td><td>${c.materia}</td><td style="text-align:right;font-weight:600;">${c.opiniones}</td></tr>`).join('')}
      </table>
    </div>
  `).join('')}

  <h2>Materias más consultadas, por facultad</h2>
  ${Object.keys(materiasAgrupadas).sort().map((fac) => `
    <div class="fac-block">
      <h3>${fac}</h3>
      <table>
        <tr><th>#</th><th>Materia</th><th style="text-align:right;">Opiniones</th></tr>
        ${materiasAgrupadas[fac].map((m, i) => `<tr><td>${i+1}</td><td>${m.materia}</td><td style="text-align:right;font-weight:600;">${m.opiniones}</td></tr>`).join('')}
      </table>
    </div>
  `).join('')}

  <div class="footer">
    <strong>Metodología</strong>: datos extraídos de la base de datos de Muy App (muyapp.com) el ${today}.
    Las opiniones son escritas por estudiantes registrados, moderadas y anónimas por default.
    Los rankings reflejan <em>volumen de opinión</em>, no "calidad" ni "rating": son las cátedras y materias donde los estudiantes más activamente buscan información o dejan su experiencia.
    Para solicitar cortes específicos (por carrera, por año, por tag), contactar: tomas@muyapp.com.
  </div>
</body>
</html>`;

  process.stdout.write(html);
}

main().catch((e) => { console.error(e); process.exit(1); });
