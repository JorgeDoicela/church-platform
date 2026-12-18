import { ChurchLandingContent } from '../models/landing.models';

export const DEFAULT_LANDING_CONTENT: ChurchLandingContent = {
  churchShortName: 'IBSS',
  churchFullName: 'Iglesia Bautista Soberano Señor',
  heroSlides: [
    {
      id: 'slide-bienvenida',
      badge: 'DOMINGOS 8:00 AM & 11:00 AM · GUAMANÍ - CORNEJO',
      title: 'Bienvenidos a IBSS',
      accentTitle: 'Una familia de fe',
      subtitle:
        'Conoce nuestra iglesia, nuestra visión bíblica y las diferentes maneras de caminar juntos en comunidad.',
      imageUrl: '/images/landing/community/10-comunion-circulo-fachada.webp',
      imagePosition: 'center 38%',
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
      imageUrl: '/images/landing/community/12-biblia-pulpito-adoracion.webp',
      imagePosition: 'center 42%',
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
      imageUrl: '/images/landing/community/11-portada-iglesia-exterior.webp',
      imagePosition: 'center 42%',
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
      description: 'Servicios semanales para adorar y crecer juntos en la Palabra.',
      ctaLabel: 'Ver guía y mapa',
      href: '/visitanos',
      route: '/visitanos',
      icon: 'community',
      imageUrl: '/images/landing/community/08-auditorio-espaldas-culto.webp',
      imageAlt: 'Congregación reunida en el auditorio principal escuchando la enseñanza bíblica',
      imagePosition: 'center 35%'
    },
    {
      id: 'inv-comunidad',
      eyebrow: 'COMUNIDAD Y RECURSOS',
      title: 'Escucha y comparte la Palabra',
      description: 'Explora nuestras series expositivas, notas de estudio y predicaciones recientes.',
      ctaLabel: 'Ver sermones',
      href: '/sermones',
      route: '/sermones',
      icon: 'globe',
      imageUrl: '/images/landing/community/07-auditorio-soberano-senor.webp',
      imageAlt: 'Auditorio de la Iglesia Bautista Soberano Señor reunido durante la predicación semanal',
      imagePosition: 'center 35%'
    }
  ],
  featuredSermonEyebrow: 'SERMÓN DESTACADO',
  featuredSermonHeading: 'Prédica de la semana',
  featuredSermon: {
    id: 'sermon-01',
    seriesTag: 'EL EVANGELIO SEGÚN LUCAS',
    title: 'La Navidad es de Todos y por Todos',
    excerpt:
      '«Os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor». Una exposición sobre Lucas 2:4-20, la humildad de la encarnación y las buenas nuevas de gran gozo para todo el pueblo.',
    preacher: 'Pastor Adrián Muñoz',
    preacherRole: 'Pastor',
    dateLabel: '14 DIC, 2026',
    scriptureRef: 'LUCAS 2:4-20',
    videoEmbedUrl: 'https://www.youtube-nocookie.com/embed/p4GRD8Kw09A?rel=0&modestbranding=1',
    imageUrl: '/images/uploads/sermons/2026/12/la-navidad-es-de-todos-y-por-todos.webp',
    imageAlt: 'La Navidad es de Todos y por Todos — Pastor Adrián Muñoz, Lucas 2:4-20',
    imagePosition: 'center center'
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
      imageUrl: '/images/landing/community/16-silueta-luz-adoracion.webp',
      imageAlt: 'Congregación adorando en contraluz dentro del auditorio principal de IBSS',
      imagePosition: 'center 35%'
    },
    {
      id: 'evt-oracion',
      dateLabel: 'SÁBADO, 19 DE DICIEMBRE',
      title: 'Tiempo de Oración Congregacional',
      timeRange: '6:30 a. m. - 8:00 a. m.',
      location: 'Salón de Comunión · IBSS',
      description:
        'Reunión matutina para interceder juntos por las familias, los ministerios locales y la obra misionera.',
      imageUrl: '/images/landing/community/14-salon-luces-comunion.webp',
      imageAlt: 'Reunión congregacional de oración y comunión en ambiente cálido',
      imagePosition: 'center 35%'
    },
    {
      id: 'evt-estudio',
      dateLabel: 'MIÉRCOLES, 23 DE DICIEMBRE',
      title: 'Estudio Bíblico de Mitad de Semana',
      timeRange: '7:30 p. m. - 9:00 p. m.',
      location: 'Auditorio Principal · IBSS',
      description:
        'Exposición versículo a versículo y espacio de diálogo en comunidad abierto a visitantes y miembros.',
      imageUrl: '/images/landing/community/13-coliseo-adoracion-espaldas.webp',
      imageAlt: 'Congregación reunida en plano amplio adorando y compartiendo la enseñanza bíblica',
      imagePosition: 'center 35%'
    }
  ],
  quoteText:
    'La misma gracia de Dios que nos trajo a Su presencia es la gracia que nos mantiene en Su presencia y nos preserva hasta el final.',
  quoteAttribution: 'Enseñanza Dominical',
  quoteBackgroundUrl: '/images/landing/community/03-auditorio-adoracion-amplio.webp',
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
      imageAlt: 'Biblia abierta iluminada por luz natural cálida',
      imagePosition: 'center'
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
      imageAlt: 'Silueta minimalista de una cruz al atardecer',
      imagePosition: 'center'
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
      imageAlt: 'Auditorio congregacional con iluminación cálida tenue',
      imagePosition: 'center'
    }
  ],
  visitInfo: {
    eyebrow: 'UBICACIÓN',
    title: 'Visítanos',
    subtitle: 'Estamos aquí para recibirte.',
    address: 'Guamaní - Cornejo, Leopoldo Chávez y Francisco Campos · Quito',
    mapsUrl: 'https://maps.app.goo.gl/rHErApan2rfUk6YG8',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=-0.3262868,-78.5592133',
    mapEmbedUrl:
      'https://maps.google.com/maps?q=Iglesia+Bautista+Soberano+Se%C3%B1or,@-0.3262868,-78.5592133&hl=es&z=15&output=embed',
    coordinatesText: '-0.3263, -78.5592',
    scheduleSummary: 'Domingos 8:00 AM y 11:00 AM · Miércoles 7:30 PM',
    mapCoordinatesLabel: 'Templo Principal · Guamaní - Cornejo'
  },
  serviceTimes: [
    'Domingos: 8:00 AM y 11:00 AM',
    'Miércoles (Estudio Bíblico): 7:30 PM'
  ]
};
