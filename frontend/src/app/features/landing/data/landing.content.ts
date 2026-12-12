import { ChurchLandingContent } from '../models/landing.models';

export const DEFAULT_LANDING_CONTENT: ChurchLandingContent = {
  churchShortName: 'IBSS',
  churchFullName: 'Iglesia Bautista Soberano Señor',
  heroSlides: [
    {
      id: 'slide-bienvenida',
      badge: 'DOMINGOS 9:00 AM & 11:30 AM · MIÉRCOLES 7:30 PM',
      title: 'Bienvenidos a IBSS',
      accentTitle: 'Una familia de fe',
      subtitle:
        'Conoce nuestra iglesia, nuestra visión bíblica y las diferentes maneras de caminar juntos en comunidad.',
      imageUrl: '/images/landing/hero-church.webp',
      primaryCtaLabel: 'Conócenos',
      primaryCtaHref: '#involucrate',
      secondaryCtaLabel: 'Ver en Vivo',
      secondaryCtaHref: '#ultimo-sermon'
    },
    {
      id: 'slide-palabra',
      badge: 'ENSEÑANZA BÍBLICA EXPOSITIVA',
      title: 'Arraigados en la Palabra',
      accentTitle: 'Para la gloria de Dios',
      subtitle:
        'Cada semana nos reunimos para adorar, estudiar las Escrituras con fidelidad y edificarnos unos a otros.',
      imageUrl: '/images/landing/sermon-1.webp',
      primaryCtaLabel: 'Último sermón',
      primaryCtaHref: '#ultimo-sermon',
      secondaryCtaLabel: 'Explorar sermones',
      secondaryCtaHref: '#sermones'
    },
    {
      id: 'slide-comunidad',
      badge: 'MINISTERIOS Y COMUNIÓN',
      title: 'Sirviendo juntos',
      accentTitle: 'En cada generación',
      subtitle:
        'Participa en nuestras reuniones, grupos de oración y actividades abiertas para toda la familia.',
      imageUrl: '/images/landing/sermon-3.webp',
      primaryCtaLabel: 'Próximos eventos',
      primaryCtaHref: '#eventos',
      secondaryCtaLabel: 'Cómo llegar',
      secondaryCtaHref: '#visitanos'
    }
  ],
  involvementTitle: 'Formas de involucrarte',
  involvementSubtitle: 'Descubre cómo ser parte de nuestra comunidad.',
  involvementCards: [
    {
      id: 'inv-visitanos',
      eyebrow: 'REUNIONES DOMINICALES',
      title: 'Visítanos',
      ctaLabel: 'Ver dirección',
      href: '#visitanos',
      icon: 'community',
      imageUrl: '/images/landing/hero-church.webp',
      imageAlt: 'Congregación reunida en un ambiente de comunión'
    },
    {
      id: 'inv-comunidad',
      eyebrow: 'COMUNIDAD Y RECURSOS',
      title: 'Escucha y comparte la Palabra',
      ctaLabel: 'Ver sermones',
      href: '#sermones',
      icon: 'globe',
      imageUrl: '/images/landing/sermon-1.webp',
      imageAlt: 'Biblia abierta para estudio y predicación semanal'
    }
  ],
  featuredSermonEyebrow: 'SERMÓN DESTACADO',
  featuredSermonHeading: 'Prédica de la semana',
  featuredSermon: {
    id: 'sermon-01',
    seriesTag: 'ÚLTIMA PREDICACIÓN',
    title: 'La luz que disipa nuestras tinieblas',
    excerpt:
      '«Dios es Luz, y en Él no hay ninguna tiniebla». Una exposición sobre la fidelidad de Dios, la claridad de Su Palabra y el llamado a caminar en comunión genuina como iglesia local.',
    preacher: 'Equipo Pastoral',
    preacherRole: 'Pastor',
    dateLabel: '07 DIC, 2026',
    scriptureRef: '1 JUAN 1:5-10',
    imageUrl: '/images/landing/sermon-featured.webp',
    imageAlt: 'Rayos de luz dorada abriéndose paso sobre el mar al amanecer'
  },
  eventsEyebrow: 'EVENTOS',
  eventsHeading: 'Próximas actividades',
  eventsSubtitle: 'Encuentra actividades abiertas para participar, registrarte y compartir en comunidad.',
  events: [
    {
      id: 'evt-adoracion',
      dateLabel: 'VIERNES, 18 DE DICIEMBRE',
      title: 'Noche de Adoración y Gratitud',
      timeRange: '7:30 p. m. - 9:30 p. m.',
      location: 'Auditorio Principal · IBSS',
      description:
        'Un tiempo especial de alabanza congregacional, lectura bíblica y gratitud por la fidelidad de Dios durante todo el año.',
      imageUrl: '/images/landing/sermon-3.webp',
      imageAlt: 'Auditorio preparado para la noche de adoración congregacional'
    },
    {
      id: 'evt-oracion',
      dateLabel: 'SÁBADO, 19 DE DICIEMBRE',
      title: 'Tiempo de Oración Congregacional',
      timeRange: '6:30 a. m. - 8:00 a. m.',
      location: 'Salón de Comunión · IBSS',
      description:
        'Reunión matutina para interceder juntos por las familias, los ministerios locales y la obra misionera.',
      imageUrl: '/images/landing/sermon-2.webp',
      imageAlt: 'Silueta de una cruz al amanecer representando el tiempo de oración'
    },
    {
      id: 'evt-estudio',
      dateLabel: 'MIÉRCOLES, 23 DE DICIEMBRE',
      title: 'Estudio Bíblico de Mitad de Semana',
      timeRange: '7:30 p. m. - 9:00 p. m.',
      location: 'Auditorio Principal · IBSS',
      description:
        'Exposición versículo a versículo y espacio de diálogo en comunidad abierto a visitantes y miembros.',
      imageUrl: '/images/landing/sermon-1.webp',
      imageAlt: 'Biblia abierta para el estudio bíblico semanal'
    }
  ],
  quoteText:
    'La misma gracia de Dios que nos trajo a Su presencia es la gracia que nos mantiene en Su presencia y nos preserva hasta el final.',
  quoteAttribution: 'Enseñanza Dominical',
  quoteBackgroundUrl: '/images/landing/sermon-3.webp',
  recentSermons: [
    {
      id: 'sermon-02',
      seriesTag: 'HEBREOS 8',
      title: 'Un nuevo pacto y una mejor relación con Dios',
      excerpt:
        'Un recorrido por las promesas cumplidas en Cristo y la seguridad de acercarnos con confianza al trono de la gracia.',
      preacher: 'Equipo Pastoral',
      preacherRole: 'Pastor',
      dateLabel: '29 NOV, 2026',
      scriptureRef: 'HEBREOS 8:1-13',
      imageUrl: '/images/landing/sermon-1.webp',
      imageAlt: 'Biblia abierta iluminada por luz natural cálida'
    },
    {
      id: 'sermon-03',
      seriesTag: 'HEBREOS 7',
      title: 'Cristo, nuestro sumo sacerdote fiel',
      excerpt:
        'La suficiencia de la obra intercesora de Cristo y cómo transforma nuestra vida diaria de adoración y servicio.',
      preacher: 'Equipo Pastoral',
      preacherRole: 'Pastor',
      dateLabel: '22 NOV, 2026',
      scriptureRef: 'HEBREOS 7:1-19',
      imageUrl: '/images/landing/sermon-2.webp',
      imageAlt: 'Silueta minimalista de una cruz al atardecer'
    },
    {
      id: 'sermon-04',
      seriesTag: 'LUCAS 23',
      title: 'Gracia redentora en la cruz',
      excerpt:
        'Reflexión sobre el evangelio, el perdón inmerecido y la esperanza viva que sustenta a toda la congregación.',
      preacher: 'Equipo Pastoral',
      preacherRole: 'Pastor',
      dateLabel: '15 NOV, 2026',
      scriptureRef: 'LUCAS 23:33-43',
      imageUrl: '/images/landing/sermon-3.webp',
      imageAlt: 'Auditorio congregacional con iluminación cálida tenue'
    }
  ],
  visitInfo: {
    eyebrow: 'UBICACIÓN',
    title: 'Visítanos',
    subtitle: 'Estamos aquí para recibirte.',
    address: 'Dirección de la iglesia — Ciudad (actualizar con sede oficial)',
    mapsUrl: 'https://maps.google.com/?q=Iglesia+Bautista+Soberano+Senor',
    scheduleSummary: 'Domingos 9:00 AM y 11:30 AM · Miércoles 7:30 PM',
    phone: '+1 (000) 000-0000',
    email: 'contacto@ibss.org',
    mapCoordinatesLabel: 'Sede Principal · IBSS'
  },
  serviceTimes: [
    'Domingos: 9:00 AM y 11:30 AM',
    'Miércoles (Estudio Bíblico): 7:30 PM'
  ]
};
