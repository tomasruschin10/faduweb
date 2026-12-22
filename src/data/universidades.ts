// Catálogo de universidades para landings SEO + captador de interés.
// Arranca con Argentina (top 25) + hubs internacionales para expansión.

export type Universidad = {
  slug: string;
  nombre: string;
  sigla: string;
  tipo: "nacional" | "privada" | "provincial" | "internacional";
  pais: string;
  ciudad: string;
  alumnos_aprox: string;
  descripcion: string;
  carreras_destacadas: string[];
  web_oficial: string;
  anio_fundacion?: number;
  sedes?: string;
};

export const UNIVERSIDADES: Universidad[] = [
  // --- ARGENTINA — NACIONALES ---
  {
    slug: "utn",
    nombre: "Universidad Tecnológica Nacional",
    sigla: "UTN",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Buenos Aires + 30 regionales",
    alumnos_aprox: "100.000+",
    descripcion:
      "La universidad pública especializada en ingeniería más grande de Argentina. Ingeniería en Sistemas, Industrial, Civil, Mecánica, Electrónica y más. Red federal con sedes en todo el país.",
    carreras_destacadas: ["Ingeniería en Sistemas", "Ingeniería Industrial", "Ingeniería Civil", "Ingeniería Mecánica", "Ingeniería Electrónica"],
    web_oficial: "https://www.utn.edu.ar",
    anio_fundacion: 1948,
    sedes: "Buenos Aires (FRBA), Avellaneda (FRA), La Plata (FRLP), Córdoba, Rosario, Mendoza y más",
  },
  {
    slug: "unlp",
    nombre: "Universidad Nacional de La Plata",
    sigla: "UNLP",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "La Plata",
    alumnos_aprox: "120.000+",
    descripcion:
      "Una de las universidades públicas más prestigiosas de Argentina, con 17 facultades. Referente en ciencias exactas, humanidades, medicina, ingeniería y arte.",
    carreras_destacadas: ["Medicina", "Abogacía", "Arquitectura", "Ingeniería", "Bellas Artes", "Veterinaria"],
    web_oficial: "https://www.unlp.edu.ar",
    anio_fundacion: 1897,
  },
  {
    slug: "unc",
    nombre: "Universidad Nacional de Córdoba",
    sigla: "UNC",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Córdoba",
    alumnos_aprox: "140.000+",
    descripcion:
      "La universidad más antigua de Argentina (fundada en 1613). Una de las más grandes y prestigiosas del país, con 15 facultades. La universidad del país de mayor tradición académica.",
    carreras_destacadas: ["Medicina", "Abogacía", "Arquitectura", "Ciencias Económicas", "Psicología"],
    web_oficial: "https://www.unc.edu.ar",
    anio_fundacion: 1613,
  },
  {
    slug: "unr",
    nombre: "Universidad Nacional de Rosario",
    sigla: "UNR",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Rosario",
    alumnos_aprox: "80.000+",
    descripcion:
      "La universidad pública más importante de Santa Fe, con fuerte presencia en medicina, ciencias económicas y humanidades.",
    carreras_destacadas: ["Medicina", "Odontología", "Psicología", "Ciencias Económicas", "Arquitectura"],
    web_oficial: "https://www.unr.edu.ar",
    anio_fundacion: 1968,
  },
  {
    slug: "unt",
    nombre: "Universidad Nacional de Tucumán",
    sigla: "UNT",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "San Miguel de Tucumán",
    alumnos_aprox: "80.000+",
    descripcion:
      "Universidad pública con fuerte presencia en el norte argentino. Carreras en ciencias de la salud, agronomía, ingeniería y ciencias sociales.",
    carreras_destacadas: ["Medicina", "Abogacía", "Ingeniería", "Agronomía", "Arquitectura"],
    web_oficial: "https://www.unt.edu.ar",
    anio_fundacion: 1914,
  },
  {
    slug: "uncuyo",
    nombre: "Universidad Nacional de Cuyo",
    sigla: "UNCuyo",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Mendoza",
    alumnos_aprox: "40.000+",
    descripcion:
      "Principal universidad pública de Mendoza y Cuyo. Fuerte en ingeniería, agronomía, arte y ciencias económicas.",
    carreras_destacadas: ["Medicina", "Ingeniería", "Agronomía", "Derecho", "Arte y Diseño"],
    web_oficial: "https://www.uncuyo.edu.ar",
    anio_fundacion: 1939,
  },
  {
    slug: "unlam",
    nombre: "Universidad Nacional de La Matanza",
    sigla: "UNLaM",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "San Justo, La Matanza",
    alumnos_aprox: "60.000+",
    descripcion:
      "Universidad pública del conurbano bonaerense, con oferta amplia en ciencias económicas, salud, derecho e ingeniería.",
    carreras_destacadas: ["Contador Público", "Administración", "Ingeniería", "Derecho", "Comunicación"],
    web_oficial: "https://www.unlam.edu.ar",
    anio_fundacion: 1989,
  },
  {
    slug: "unne",
    nombre: "Universidad Nacional del Nordeste",
    sigla: "UNNE",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Corrientes / Resistencia",
    alumnos_aprox: "60.000+",
    descripcion:
      "Universidad pública con sedes en Corrientes y Chaco. Fuerte en veterinaria, agronomía, medicina y arquitectura.",
    carreras_destacadas: ["Veterinaria", "Medicina", "Agronomía", "Arquitectura", "Abogacía"],
    web_oficial: "https://www.unne.edu.ar",
    anio_fundacion: 1956,
  },
  {
    slug: "unq",
    nombre: "Universidad Nacional de Quilmes",
    sigla: "UNQ",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Bernal",
    alumnos_aprox: "30.000+",
    descripcion:
      "Universidad pública del conurbano sur. Fuerte en ciencias sociales, comunicación, biotecnología y educación a distancia.",
    carreras_destacadas: ["Comunicación Social", "Biotecnología", "Administración", "Educación"],
    web_oficial: "https://www.unq.edu.ar",
    anio_fundacion: 1989,
  },
  {
    slug: "untref",
    nombre: "Universidad Nacional de Tres de Febrero",
    sigla: "UNTREF",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Caseros",
    alumnos_aprox: "25.000+",
    descripcion:
      "Universidad pública con fuerte identidad en artes, humanidades y ciencias sociales.",
    carreras_destacadas: ["Artes Electrónicas", "Historia", "Administración", "Gestión Cultural", "Psicología"],
    web_oficial: "https://www.untref.edu.ar",
    anio_fundacion: 1995,
  },
  {
    slug: "ungs",
    nombre: "Universidad Nacional de General Sarmiento",
    sigla: "UNGS",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Los Polvorines",
    alumnos_aprox: "15.000+",
    descripcion:
      "Universidad pública del conurbano norte. Fuerte en economía, educación, ingeniería industrial y urbanismo.",
    carreras_destacadas: ["Economía Política", "Educación", "Ingeniería Industrial", "Urbanismo"],
    web_oficial: "https://www.ungs.edu.ar",
    anio_fundacion: 1992,
  },
  {
    slug: "unm",
    nombre: "Universidad Nacional de Moreno",
    sigla: "UNM",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Moreno",
    alumnos_aprox: "20.000+",
    descripcion:
      "Universidad pública del conurbano oeste. Oferta amplia en ciencias económicas, educación e ingeniería.",
    carreras_destacadas: ["Contador Público", "Administración", "Educación", "Ingeniería"],
    web_oficial: "https://www.unm.edu.ar",
    anio_fundacion: 2009,
  },
  {
    slug: "unaj",
    nombre: "Universidad Nacional Arturo Jauretche",
    sigla: "UNAJ",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "Florencio Varela",
    alumnos_aprox: "25.000+",
    descripcion:
      "Universidad pública del conurbano sur. Fuerte en salud, ingeniería y ciencias sociales.",
    carreras_destacadas: ["Enfermería", "Medicina", "Ingeniería", "Trabajo Social"],
    web_oficial: "https://www.unaj.edu.ar",
    anio_fundacion: 2009,
  },
  {
    slug: "unsam",
    nombre: "Universidad Nacional de San Martín",
    sigla: "UNSAM",
    tipo: "nacional",
    pais: "Argentina",
    ciudad: "San Martín",
    alumnos_aprox: "20.000+",
    descripcion:
      "Universidad pública con alta reputación en investigación y posgrados. Fuerte en ciencias, humanidades y arte.",
    carreras_destacadas: ["Biotecnología", "Economía", "Cine", "Historia del Arte", "Relaciones Internacionales"],
    web_oficial: "https://www.unsam.edu.ar",
    anio_fundacion: 1992,
  },

  // --- ARGENTINA — PRIVADAS TOP ---
  {
    slug: "up",
    nombre: "Universidad de Palermo",
    sigla: "UP",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "50.000+",
    descripcion:
      "Universidad privada con fuerte foco en diseño, comunicación, negocios y arquitectura. Una de las más grandes del país en estudiantes.",
    carreras_destacadas: ["Diseño Gráfico", "Publicidad", "Arquitectura", "Negocios", "Derecho"],
    web_oficial: "https://www.palermo.edu",
    anio_fundacion: 1986,
  },
  {
    slug: "uade",
    nombre: "Universidad Argentina de la Empresa",
    sigla: "UADE",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "40.000+",
    descripcion:
      "Universidad privada con eje en negocios, economía, ingeniería y tecnología. Fuerte vínculo con el mundo corporativo.",
    carreras_destacadas: ["Administración", "Ingeniería en Sistemas", "Marketing", "Economía", "Derecho"],
    web_oficial: "https://www.uade.edu.ar",
    anio_fundacion: 1957,
  },
  {
    slug: "uca",
    nombre: "Universidad Católica Argentina",
    sigla: "UCA",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires + Rosario + Mendoza + Paraná",
    alumnos_aprox: "25.000+",
    descripcion:
      "Universidad privada de tradición católica con amplia oferta en derecho, economía, psicología, filosofía y comunicación.",
    carreras_destacadas: ["Abogacía", "Economía", "Psicología", "Comunicación", "Filosofía"],
    web_oficial: "https://www.uca.edu.ar",
    anio_fundacion: 1958,
  },
  {
    slug: "austral",
    nombre: "Universidad Austral",
    sigla: "Austral",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Pilar + Buenos Aires + Rosario",
    alumnos_aprox: "15.000+",
    descripcion:
      "Universidad privada reconocida por su rigor académico en medicina, ingeniería y negocios. Campus grande en Pilar.",
    carreras_destacadas: ["Medicina", "Ingeniería", "Economía", "Derecho", "Comunicación"],
    web_oficial: "https://www.austral.edu.ar",
    anio_fundacion: 1991,
  },
  {
    slug: "itba",
    nombre: "Instituto Tecnológico de Buenos Aires",
    sigla: "ITBA",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "5.000+",
    descripcion:
      "Universidad privada chica y exclusiva, especializada en ingeniería y tecnología. Alto nivel de selección.",
    carreras_destacadas: ["Ingeniería Informática", "Ingeniería Industrial", "Bioingeniería", "Ingeniería Mecánica"],
    web_oficial: "https://www.itba.edu.ar",
    anio_fundacion: 1959,
  },
  {
    slug: "ditella",
    nombre: "Universidad Torcuato Di Tella",
    sigla: "UTDT",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "8.000+",
    descripcion:
      "Universidad privada con foco en ciencias sociales, economía, derecho y arte. Prestigio internacional en economía.",
    carreras_destacadas: ["Economía", "Ciencia Política", "Derecho", "Historia", "Negocios"],
    web_oficial: "https://www.utdt.edu",
    anio_fundacion: 1991,
  },
  {
    slug: "san-andres",
    nombre: "Universidad de San Andrés",
    sigla: "UdeSA",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Victoria",
    alumnos_aprox: "5.000+",
    descripcion:
      "Universidad privada chica con reputación internacional. Fuerte en humanidades, economía y negocios.",
    carreras_destacadas: ["Economía", "Administración", "Comunicación", "Historia", "Ciencia Política"],
    web_oficial: "https://www.udesa.edu.ar",
    anio_fundacion: 1988,
  },
  {
    slug: "ub",
    nombre: "Universidad de Belgrano",
    sigla: "UB",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "10.000+",
    descripcion:
      "Universidad privada con amplia oferta en derecho, humanidades, ciencias económicas y arquitectura.",
    carreras_destacadas: ["Abogacía", "Arquitectura", "Relaciones Internacionales", "Psicología"],
    web_oficial: "https://www.ub.edu.ar",
    anio_fundacion: 1964,
  },
  {
    slug: "ucema",
    nombre: "Universidad del CEMA",
    sigla: "UCEMA",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Buenos Aires",
    alumnos_aprox: "4.000+",
    descripcion:
      "Universidad privada con tradición en economía, finanzas y negocios. Muchos egresados en bancos y consultoras.",
    carreras_destacadas: ["Economía", "Finanzas", "Administración", "Marketing", "Dirección de Empresas"],
    web_oficial: "https://www.ucema.edu.ar",
    anio_fundacion: 1978,
  },
  {
    slug: "siglo21",
    nombre: "Universidad Siglo 21",
    sigla: "Siglo 21",
    tipo: "privada",
    pais: "Argentina",
    ciudad: "Córdoba + online",
    alumnos_aprox: "80.000+",
    descripcion:
      "Universidad privada con eje en modalidad a distancia y presencial. Una de las más grandes del país en estudiantes online.",
    carreras_destacadas: ["Administración", "Abogacía", "Marketing", "Psicología", "Comunicación"],
    web_oficial: "https://www.21.edu.ar",
    anio_fundacion: 1995,
  },

  // --- INTERNACIONAL (hubs a futuro) ---
  {
    slug: "unam",
    nombre: "Universidad Nacional Autónoma de México",
    sigla: "UNAM",
    tipo: "internacional",
    pais: "México",
    ciudad: "Ciudad de México",
    alumnos_aprox: "370.000+",
    descripcion:
      "La universidad más grande de Latinoamérica. Pública, gratuita y con amplia oferta en todas las áreas.",
    carreras_destacadas: ["Medicina", "Derecho", "Ingeniería", "Arquitectura", "Economía"],
    web_oficial: "https://www.unam.mx",
    anio_fundacion: 1551,
  },
  {
    slug: "uchile",
    nombre: "Universidad de Chile",
    sigla: "UChile",
    tipo: "internacional",
    pais: "Chile",
    ciudad: "Santiago",
    alumnos_aprox: "45.000+",
    descripcion:
      "La universidad pública más antigua y prestigiosa de Chile. Alto nivel académico en todas sus áreas.",
    carreras_destacadas: ["Medicina", "Ingeniería", "Derecho", "Arquitectura", "Economía"],
    web_oficial: "https://www.uchile.cl",
    anio_fundacion: 1842,
  },
  {
    slug: "udelar",
    nombre: "Universidad de la República",
    sigla: "UDELAR",
    tipo: "internacional",
    pais: "Uruguay",
    ciudad: "Montevideo",
    alumnos_aprox: "140.000+",
    descripcion:
      "La principal universidad pública de Uruguay. Gratuita, con sedes en varios departamentos.",
    carreras_destacadas: ["Medicina", "Abogacía", "Ingeniería", "Arquitectura", "Agronomía"],
    web_oficial: "https://www.udelar.edu.uy",
    anio_fundacion: 1849,
  },
  {
    slug: "usp",
    nombre: "Universidad de São Paulo",
    sigla: "USP",
    tipo: "internacional",
    pais: "Brasil",
    ciudad: "São Paulo",
    alumnos_aprox: "95.000+",
    descripcion:
      "La universidad pública más prestigiosa de Brasil y una de las mejores de Latinoamérica.",
    carreras_destacadas: ["Medicina", "Ingeniería", "Derecho", "Economía", "Arquitectura"],
    web_oficial: "https://www.usp.br",
    anio_fundacion: 1934,
  },
  {
    slug: "u-nacional-colombia",
    nombre: "Universidad Nacional de Colombia",
    sigla: "UNAL",
    tipo: "internacional",
    pais: "Colombia",
    ciudad: "Bogotá + sedes",
    alumnos_aprox: "55.000+",
    descripcion:
      "La principal universidad pública de Colombia, con sedes en Bogotá, Medellín, Manizales y Palmira.",
    carreras_destacadas: ["Medicina", "Ingeniería", "Derecho", "Arquitectura", "Economía"],
    web_oficial: "https://unal.edu.co",
    anio_fundacion: 1867,
  },
];

export function getUniversidadBySlug(slug: string): Universidad | undefined {
  return UNIVERSIDADES.find((u) => u.slug === slug);
}

export const UNIVERSIDADES_POR_PAIS = {
  "Argentina": UNIVERSIDADES.filter((u) => u.pais === "Argentina"),
  "México": UNIVERSIDADES.filter((u) => u.pais === "México"),
  "Chile": UNIVERSIDADES.filter((u) => u.pais === "Chile"),
  "Uruguay": UNIVERSIDADES.filter((u) => u.pais === "Uruguay"),
  "Brasil": UNIVERSIDADES.filter((u) => u.pais === "Brasil"),
  "Colombia": UNIVERSIDADES.filter((u) => u.pais === "Colombia"),
};
