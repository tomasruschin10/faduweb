// Hub de preguntas frecuentes sobre la UBA — base para /preguntas-frecuentes-uba
// Cada entrada se vuelca al schema FAQPage y a la UI (accordion por secciones).

export type FaqItem = { q: string; a: string };
export type FaqSection = { id: string; titulo: string; descripcion: string; items: FaqItem[] };

export const FAQ_UBA: FaqSection[] = [
  {
    id: "ingreso",
    titulo: "Ingreso y CBC",
    descripcion: "Cómo anotarse, qué es el CBC y cuándo empieza el ciclo lectivo.",
    items: [
      { q: "¿Cuándo abre la inscripción en la UBA?", a: "La preinscripción al CBC abre entre septiembre y diciembre del año previo. Las fechas exactas se publican en inscripcion.uba.ar." },
      { q: "¿Qué es el CBC?", a: "El Ciclo Básico Común. Son 6 materias que todos los ingresantes a UBA hacen en su primer año, con contenido general y específico de la orientación." },
      { q: "¿El CBC es eliminatorio?", a: "No. El CBC es nivelatorio: si desaprobás una materia la recursás o la rendís libre, pero no quedás afuera de la carrera." },
      { q: "¿Se puede entrar sin tener el título secundario?", a: "Podés inscribirte con constancia de título en trámite. Tenés tiempo para entregar el título oficial hasta cierta fecha del primer cuatrimestre." },
      { q: "¿Se puede cambiar de carrera después del CBC?", a: "Sí. Si ya hiciste el CBC de una carrera y querés cambiar a otra, muchas materias convalidan. Cada facultad tiene su reglamento de pase." },
      { q: "¿La UBA es gratis también para extranjeros?", a: "Sí, es gratuita para todos. Los extranjeros sin residencia pagan un arancel reducido en algunos casos (ley de aranceles a extranjeros no residentes, 2023)." },
    ],
  },
  {
    id: "cursada",
    titulo: "Cursada y materias",
    descripcion: "Cómo armar el horario, correlativas, parciales y asistencia.",
    items: [
      { q: "¿Cómo armo mi horario cada cuatrimestre?", a: "Ves las ofertas de cátedra, elegís las que te convienen (horario, modalidad, profesor) y te inscribís por SIU-Guaraní. Muy App tiene un armador de horarios en /armador-horarios-uba." },
      { q: "¿Qué es una correlativa?", a: "Una materia que tenés que tener aprobada (o regularizada) antes de poder cursar otra. Están definidas en el plan de estudios de tu carrera." },
      { q: "¿Qué es tener una materia regular?", a: "Haberla cursado y aprobado las instancias de cursada, aunque te falte rendir el final. Te permite cursar correlativas." },
      { q: "¿Cuánta asistencia hay que tener?", a: "Depende de la cátedra, pero suele ser 75% mínimo. Cada materia lo fija en su programa." },
      { q: "¿Qué pasa si falto a un parcial?", a: "La mayoría de las cátedras dan un recuperatorio al final del cuatrimestre. Si faltás al recuperatorio sin justificativo, perdés la cursada." },
    ],
  },
  {
    id: "finales",
    titulo: "Finales y promoción",
    descripcion: "Mesas, promoción directa, final libre y recursado.",
    items: [
      { q: "¿Cuántas mesas de final hay por año?", a: "En general hay mesas en diciembre/febrero, julio/agosto y un par intermedias (abril, octubre). Varía por facultad." },
      { q: "¿Qué es promocionar una materia?", a: "Aprobar sin dar final por tener nota alta en los parciales (en general 7+ en todos). No todas las cátedras ofrecen promoción." },
      { q: "¿Qué es un final libre?", a: "Rendís el final sin haber cursado, con todo el programa. Más difícil que el regular pero útil si no podés cursar. No todas las materias permiten rendir libre." },
      { q: "¿Qué pasa si desapruebo 3 veces una materia?", a: "En general se considera recursado obligatorio. El reglamento varía por facultad." },
      { q: "¿Cuánto dura la regularidad de una materia?", a: "La mayoría de las facultades dan 2 años después de cursar. Pasado ese tiempo tenés que recursar o rendir libre." },
      { q: "¿Se puede ser alumno libre siempre?", a: "No todas las materias lo permiten. Las que tienen trabajos prácticos obligatorios o talleres no admiten libre." },
    ],
  },
  {
    id: "becas",
    titulo: "Becas y ayudas económicas",
    descripcion: "Beca Sarmiento, Progresar, pasantías y comedor.",
    items: [
      { q: "¿Qué es la beca Sarmiento?", a: "Beca de UBA que entrega ayuda económica mensual a estudiantes con buen rendimiento y necesidad económica. Se solicita cada año en el portal de la UBA." },
      { q: "¿Qué es Progresar?", a: "Beca nacional. Da un monto mensual para estudiantes de entre 16 y 24 años (en algunos casos hasta 30). Se gestiona por ANSES/Argentina.gob.ar." },
      { q: "¿Se puede tener Sarmiento y Progresar a la vez?", a: "Sí. Son compatibles porque las otorgan entes distintos." },
      { q: "¿Qué es el comedor universitario?", a: "Comedor con precio subsidiado para estudiantes. Algunas facultades (FFyL, FADU, FCE) tienen comedor propio con menú diario a bajo costo." },
      { q: "¿Cómo consigo una pasantía siendo estudiante UBA?", a: "Cada facultad tiene una bolsa de trabajo. También Muy App tiene /ofertas con pasantías específicas para UBA." },
    ],
  },
  {
    id: "equivalencias",
    titulo: "Equivalencias y cambios",
    descripcion: "Cambios de facultad, de carrera y equivalencias con otras universidades.",
    items: [
      { q: "¿Cómo pido equivalencia de una materia?", a: "En el departamento de alumnos de tu facultad. Presentás el programa de la materia aprobada, el analítico y el CV académico. Resuelve cada cátedra receptora." },
      { q: "¿Se puede convalidar materias de una universidad privada a UBA?", a: "Sí, pero depende de cada materia y cátedra. En general, materias teóricas básicas (Matemática, Química, Física) se convalidan más fácil que específicas." },
      { q: "¿Puedo cambiar de facultad dentro de UBA?", a: "Sí, pidiendo pase. Las materias comunes (CBC, ciclo general) suelen convalidar. Las específicas se evalúan una por una." },
      { q: "¿Qué pasa si estudié algo afuera del país?", a: "Hay dos caminos: reválida (hacer parte de la carrera para equiparar título) o convalidación parcial de materias para seguir desde donde estás." },
    ],
  },
  {
    id: "carreras",
    titulo: "Carreras y facultades",
    descripcion: "Qué se estudia, cuánto dura y cuál conviene según perfil.",
    items: [
      { q: "¿Cuántas facultades tiene la UBA?", a: "13. Agronomía, Arquitectura y Diseño (FADU), Ciencias Económicas (FCE), Ciencias Exactas y Naturales (FCEN), Ciencias Sociales (Sociales), Ciencias Veterinarias, Derecho, Farmacia y Bioquímica, Filosofía y Letras (FFyL), Ingeniería (FIUBA), Medicina, Odontología y Psicología." },
      { q: "¿Qué carreras son de UBA?", a: "Más de 100 carreras de grado. Las más buscadas: Medicina, Derecho, Abogacía, Ingeniería (varias), Arquitectura, Psicología, Ciencias Económicas (Contador, Administración, Economía), Diseño Gráfico, Diseño Industrial, Comunicación." },
      { q: "¿Cuánto dura cada carrera en UBA?", a: "Entre 5 y 6 años en papel. Medicina y Arquitectura: 6 años. Derecho, Ingeniería, Psicología, Contador: 5-6 años. Diseño: 5 años. En la práctica, dura más por el ritmo real." },
      { q: "¿Cuál es la carrera más corta en UBA?", a: "Las tecnicaturas (2-3 años) y profesorados (4 años) son las más cortas. En grado, Enfermería y algunos profesorados están en 4 años." },
      { q: "¿Cuál es la facultad más grande de UBA?", a: "Medicina y Derecho son las más numerosas en alumnos. Ciencias Económicas también tiene volumen alto." },
    ],
  },
  {
    id: "muy-app",
    titulo: "Muy App",
    descripcion: "Qué es Muy App y cómo ayuda a estudiantes UBA.",
    items: [
      { q: "¿Qué es Muy App?", a: "Una app hecha por estudiantes UBA para estudiantes UBA. Tiene opiniones de cátedras, plan de correlativas, ranking de profesores, ofertas laborales, descuentos y comunidad." },
      { q: "¿Es gratis Muy App?", a: "Sí, es gratis. La bajás de Play Store o App Store." },
      { q: "¿Está para otras universidades?", a: "Por ahora solo UBA. Estamos abriendo lista de espera para UNLP, UP, UCA, UADE, UNC y más en /universidades." },
      { q: "¿Cómo dejo una opinión?", a: "En la app, dentro de cada materia. Es anónima por default. Las moderamos para que no se pase de verso." },
    ],
  },
];
