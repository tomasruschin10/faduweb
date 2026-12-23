#!/usr/bin/env node
/**
 * Google Indexing API — pide indexación de un lote de URLs.
 *
 * Setup (una sola vez):
 * 1. Google Cloud Console → crear proyecto nuevo
 * 2. Habilitar "Indexing API"
 * 3. IAM → Service Account → crear una nueva, rol "Owner"
 * 4. Keys → Add Key → JSON. Guardás el .json
 * 5. Search Console → Settings → Users and permissions → agregás el email
 *    del service account como "Owner"
 * 6. npm i googleapis (una sola vez)
 *
 * Uso:
 *    GOOGLE_APPLICATION_CREDENTIALS=./sa.json node scripts/request-indexing.js
 *
 * Límite: 200 URLs por día por propiedad.
 */
const { google } = require('googleapis');

const URLS_PRIORITARIAS = [
  // Herramientas (alto valor, contenido único)
  'https://muyapp.com/calculadora-promedio-uba',
  'https://muyapp.com/comparar-universidades',
  'https://muyapp.com/uba-o-privada',
  'https://muyapp.com/armador-horarios-uba',
  'https://muyapp.com/sueldos-carreras-argentina',
  'https://muyapp.com/mi-historia-uba',

  // Hubs por carrera
  'https://muyapp.com/estudiar-enfermeria-argentina',
  'https://muyapp.com/estudiar-nutricion-argentina',
  'https://muyapp.com/estudiar-marketing-argentina',
  'https://muyapp.com/estudiar-veterinaria-argentina',
  'https://muyapp.com/estudiar-arquitectura-argentina',
  'https://muyapp.com/estudiar-contador-publico-argentina',

  // Comparadores UBA vs
  'https://muyapp.com/uba-vs-uca',
  'https://muyapp.com/uba-vs-uade',
  'https://muyapp.com/uba-vs-up',
  'https://muyapp.com/uba-vs-unlp',

  // Landings de universidades
  'https://muyapp.com/como-anotarse-unlp',
  'https://muyapp.com/como-anotarse-up',
  'https://muyapp.com/como-anotarse-uca',
  'https://muyapp.com/como-anotarse-uade',
  'https://muyapp.com/como-anotarse-unc',
  'https://muyapp.com/mejores-carreras-unlp',
  'https://muyapp.com/mejores-carreras-up',
  'https://muyapp.com/mejores-carreras-uca',
  'https://muyapp.com/mejores-carreras-uade',
  'https://muyapp.com/mejores-carreras-unc',
  'https://muyapp.com/medicina-unlp',
  'https://muyapp.com/medicina-unc',
  'https://muyapp.com/derecho-uca',
  'https://muyapp.com/administracion-uade',
  'https://muyapp.com/diseno-grafico-up',
];

async function main() {
  const jwt = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/indexing'],
  });
  const client = await jwt.getClient();
  const indexing = google.indexing({ version: 'v3', auth: client });

  let ok = 0, fail = 0;
  for (const url of URLS_PRIORITARIAS) {
    try {
      await indexing.urlNotifications.publish({
        requestBody: { url, type: 'URL_UPDATED' },
      });
      console.log(`✓ ${url}`);
      ok++;
      await new Promise((r) => setTimeout(r, 500)); // 2 req/s
    } catch (e) {
      console.error(`✗ ${url}:`, e.message);
      fail++;
    }
  }
  console.log(`\nTotal: ${ok} OK, ${fail} fallidas.`);
}

main().catch(console.error);
