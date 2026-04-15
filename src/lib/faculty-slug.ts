/**
 * Mapping between faculty IDs and canonical SEO slugs. Keeping this as
 * a typed constant lets us share it between static routes, dynamic
 * routes and the sitemap generator.
 */

export type FacultySlug = {
  id: number;
  slug: string;
  shortName: string;
  seoName: string;
  description: string;
};

export const FACULTY_SLUGS: FacultySlug[] = [
  {
    id: 1,
    slug: "fadu",
    shortName: "FADU",
    seoName: "Arquitectura, Diseño y Urbanismo (FADU) UBA",
    description:
      "Opiniones de cátedras, materiales y comunidad de la Facultad de Arquitectura, Diseño y Urbanismo.",
  },
  {
    id: 2,
    slug: "derecho",
    shortName: "Derecho",
    seoName: "Facultad de Derecho UBA",
    description:
      "Opiniones, materiales y ofertas laborales para estudiantes de Derecho.",
  },
  {
    id: 3,
    slug: "ingenieria",
    shortName: "Ingeniería",
    seoName: "Facultad de Ingeniería UBA",
    description:
      "Opiniones de cátedras y materiales para estudiantes de Ingeniería.",
  },
  {
    id: 4,
    slug: "medicina",
    shortName: "Medicina",
    seoName: "Facultad de Medicina UBA",
    description:
      "Opiniones, cátedras y recursos para estudiantes de Medicina.",
  },
  {
    id: 5,
    slug: "sociales",
    shortName: "Sociales",
    seoName: "Facultad de Ciencias Sociales UBA",
    description:
      "Opiniones y materiales para estudiantes de Ciencias Sociales.",
  },
  {
    id: 6,
    slug: "economicas",
    shortName: "Económicas",
    seoName: "Facultad de Ciencias Económicas UBA",
    description:
      "Opiniones, cátedras y ofertas para estudiantes de Económicas.",
  },
  {
    id: 7,
    slug: "agronomia",
    shortName: "Agronomía",
    seoName: "Facultad de Agronomía UBA",
    description: "Opiniones y recursos para estudiantes de Agronomía.",
  },
  {
    id: 8,
    slug: "exactas",
    shortName: "Exactas",
    seoName: "Facultad de Ciencias Exactas y Naturales UBA",
    description:
      "Opiniones y materiales para estudiantes de Exactas y Naturales.",
  },
  {
    id: 9,
    slug: "filosofia",
    shortName: "Filosofía y Letras",
    seoName: "Facultad de Filosofía y Letras UBA",
    description: "Opiniones y materiales para estudiantes de Filosofía y Letras.",
  },
  {
    id: 10,
    slug: "odontologia",
    shortName: "Odontología",
    seoName: "Facultad de Odontología UBA",
    description: "Opiniones y recursos para estudiantes de Odontología.",
  },
  {
    id: 11,
    slug: "psicologia",
    shortName: "Psicología",
    seoName: "Facultad de Psicología UBA",
    description: "Opiniones y materiales para estudiantes de Psicología.",
  },
  {
    id: 12,
    slug: "farmacia",
    shortName: "Farmacia y Bioquímica",
    seoName: "Facultad de Farmacia y Bioquímica UBA",
    description:
      "Opiniones y recursos para estudiantes de Farmacia y Bioquímica.",
  },
  {
    id: 13,
    slug: "veterinaria",
    shortName: "Ciencias Veterinarias",
    seoName: "Facultad de Ciencias Veterinarias UBA",
    description:
      "Opiniones y recursos para estudiantes de Ciencias Veterinarias.",
  },
];

export function getFacultyBySlug(slug: string): FacultySlug | undefined {
  return FACULTY_SLUGS.find((f) => f.slug === slug);
}

export function getFacultySlugById(id: number): FacultySlug | undefined {
  return FACULTY_SLUGS.find((f) => f.id === id);
}

/** Normalizes an arbitrary string into a URL-safe slug. */
export function slugify(input: string): string {
  return (input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
