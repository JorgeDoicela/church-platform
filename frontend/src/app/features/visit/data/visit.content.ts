import { VisitPageContent } from '../models/visit.models';

export const VISIT_PAGE_CONTENT: VisitPageContent = {
  churchShortName: 'IBSS',
  churchFullName: 'Iglesia Bautista Soberano Señor',
  heroEyebrow: 'PLANIFICA TU VISITA',
  heroTitle: 'Te esperamos en casa',
  heroSubtitle:
    'Encuentra nuestros horarios, el mapa interactivo en 2D/3D, rutas paso a paso desde el sur de Quito y todo lo que necesitas saber para tu primera visita.',
  heroImageUrl: '/images/landing/community/11-portada-iglesia-exterior.webp',
  heroImageAlt: 'Fachada exterior de la Iglesia Bautista Soberano Señor en Guamaní - Cornejo, Quito',
  addressShort: 'Guamaní - Cornejo · Quito',
  addressFull: 'Leopoldo Chávez y Francisco Campos, sector Guamaní - Cornejo, Quito, Ecuador',
  sectorLabel: 'Templo Principal · Guamaní - Cornejo',
  coordinatesLabel: '-0.3263, -78.5592',
  latitude: -0.3262868,
  longitude: -78.5592133,
  googleMapsUrl: 'https://maps.app.goo.gl/rHErApan2rfUk6YG8',
  googleDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=-0.3262868,-78.5592133',
  wazeUrl: 'https://waze.com/ul?ll=-0.3262868,-78.5592133&navigate=yes',
  googleEmbedUrl:
    'https://maps.google.com/maps?q=Iglesia+Bautista+Soberano+Se%C3%B1or,@-0.3262868,-78.5592133&hl=es&z=16&output=embed',
  schedules: [
    {
      id: 'domingo-primero',
      dayOfWeek: 0,
      hour: 8,
      minute: 0,
      durationMinutes: 105,
      badge: 'Primer culto',
      dayLabel: 'Domingos',
      timeLabel: '8:00 AM',
      title: 'Culto Dominical — Primera Reunión',
      description:
        'Adoración congregacional, lectura de las Escrituras y predicación bíblica expositiva en un ambiente familiar.',
      location: 'Auditorio Principal · IBSS',
      audienceNote: 'Abierto a familias y visitantes · Llega 10 min antes'
    },
    {
      id: 'domingo-segundo',
      dayOfWeek: 0,
      hour: 11,
      minute: 0,
      durationMinutes: 105,
      badge: 'Segundo culto',
      dayLabel: 'Domingos',
      timeLabel: '11:00 AM',
      title: 'Culto Dominical — Segunda Reunión',
      description:
        'Misma enseñanza expositiva y tiempo de comunión para quienes prefieren asistir en el horario de media mañana.',
      location: 'Auditorio Principal · IBSS',
      audienceNote: 'Espacio ideal para visitantes y familias con niños'
    },
    {
      id: 'miercoles-estudio',
      dayOfWeek: 3,
      hour: 19,
      minute: 30,
      durationMinutes: 90,
      badge: 'Mitad de semana',
      dayLabel: 'Miércoles',
      timeLabel: '7:30 PM',
      title: 'Estudio Bíblico y Oración',
      description:
        'Estudio profundo versículo a versículo y tiempo de oración congregacional en comunidad.',
      location: 'Auditorio Principal · IBSS',
      audienceNote: 'Trae tu Biblia · Entrada libre sin registro previo'
    }
  ],
  transportGuides: [
    {
      id: 'car',
      label: 'En auto o taxi',
      summary: 'Acceso directo desde la Av. Maldonado o la Av. Simón Bolívar hacia el sector Guamaní - Cornejo.',
      estimatedNote: 'Usa Waze o Google Maps con destino exacto al templo',
      steps: [
        {
          title: 'Desde la Av. Pedro Vicente Maldonado',
          detail: 'Dirígete hacia el sur hasta el sector de Guamaní (altura de Cornejo) e ingresa hacia las calles Leopoldo Chávez y Francisco Campos.'
        },
        {
          title: 'Desde la Av. Simón Bolívar',
          detail: 'Toma el desvío hacia Guamaní, desciende hacia la zona comercial de Cornejo y continúa por Leopoldo Chávez hasta la intersección con Francisco Campos.'
        },
        {
          title: 'Llegada y estacionamiento',
          detail: 'Nuestro equipo de recepción y logística orienta el ingreso los domingos desde las 7:40 AM y 10:40 AM.'
        }
      ]
    },
    {
      id: 'transit',
      label: 'Transporte público',
      summary: 'Conexión rápida mediante el corredor Ecovía Sur y buses urbanos que recorren Guamaní.',
      estimatedNote: 'Baja en el corredor sur (sector Guamaní / Cornejo)',
      steps: [
        {
          title: 'Corredor Ecovía Sur',
          detail: 'Toma la Ecovía con dirección a la Terminal Quitumbe o Guamaní y desciende en la parada más cercana al sector Cornejo.'
        },
        {
          title: 'Alimentadores y buses urbanos',
          detail: 'Puedes abordar rutas alimentadoras hacia Guamaní - Cornejo y solicitar parada cerca de Leopoldo Chávez y Francisco Campos.'
        },
        {
          title: 'Tramo final caminando',
          detail: 'Desde la avenida principal el recorrido a pie hacia el templo toma pocos minutos por calles residenciales transitadas.'
        }
      ]
    },
    {
      id: 'walk',
      label: 'Referencias locales',
      summary: 'Puntos clave para ubicar rápidamente la esquina de Leopoldo Chávez y Francisco Campos.',
      estimatedNote: 'Sector Guamaní - Cornejo · Sur de Quito',
      steps: [
        {
          title: 'Intersección exacta',
          detail: 'Nos encontramos exactamente en la confluencia de las calles Leopoldo Chávez y Francisco Campos.'
        },
        {
          title: 'Identificación visual del templo',
          detail: 'Busca la fachada principal de la Iglesia Bautista Soberano Señor (IBSS); los domingos el equipo de bienvenida está en la puerta principal.'
        },
        {
          title: 'Comparte tu ubicación',
          detail: 'Si vienes con familia o amigos, usa el botón "Copiar dirección" o "Abrir en Google Maps" para enviarles el pin exacto.'
        }
      ]
    }
  ],
  landmarks: [
    {
      id: 'lm-sector',
      title: 'Sector Guamaní - Cornejo',
      detail: 'Zona sur de Quito con acceso directo desde vías principales.'
    },
    {
      id: 'lm-streets',
      title: 'Leopoldo Chávez y Francisco Campos',
      detail: 'Referencia exacta para taxis, aplicaciones de movilidad y mapas GPS.'
    },
    {
      id: 'lm-welcome',
      title: 'Recepción en puerta principal',
      detail: 'Voluntarios identificados te guiarán al auditorio y resolverán tus dudas.'
    }
  ],
  firstVisitHighlights: [
    {
      id: 'fv-time',
      icon: 'clock',
      title: 'Duración aproximada',
      description: 'Nuestros cultos dominicales duran alrededor de 1 hora y 45 minutos, combinando alabanza bíblica, lectura y predicación expositiva.'
    },
    {
      id: 'fv-welcome',
      icon: 'heart',
      title: 'Ven tal como estás',
      description: 'No existe un código de vestimenta estricto. Encontrarás personas con ropa casual y formal adorando juntas con sencillez.'
    },
    {
      id: 'fv-family',
      icon: 'users',
      title: 'Ambiente para toda la familia',
      description: 'Las familias, jóvenes y niños son bienvenidos en cada reunión. Nuestro equipo de recepción te ayudará a ubicarte cómodamente.'
    },
    {
      id: 'fv-bible',
      icon: 'shield',
      title: 'Enseñanza centrada en la Biblia',
      description: 'Si no tienes una Biblia a mano, puedes seguir la lectura desde tu celular o pedirnos una copia prestada al llegar.'
    }
  ],
  faqs: [
    {
      id: 'faq-register',
      question: '¿Necesito registrarme antes de asistir a un culto?',
      answer: 'No necesitas registro previo ni entrada. Puedes llegar directamente a cualquiera de nuestras reuniones de los domingos (8:00 AM o 11:00 AM) o miércoles (7:30 PM).'
    },
    {
      id: 'faq-early',
      question: '¿Con cuánta anticipación recomiendan llegar?',
      answer: 'Te sugerimos llegar entre 10 y 15 minutos antes del inicio para estacionar o ingresar con tranquilidad y saludar al equipo de bienvenida.'
    },
    {
      id: 'faq-online',
      question: '¿Qué pasa si un domingo no puedo asistir presencialmente?',
      answer: 'Puedes acompañarnos en directo desde nuestra sección En vivo (/envivo) o escuchar la predicación posteriormente en la Biblioteca de Sermones (/sermones).'
    },
    {
      id: 'faq-diff',
      question: '¿Cuál es la diferencia entre el culto de las 8:00 AM y el de las 11:00 AM?',
      answer: 'Ambos cultos comparten la misma enseñanza bíblica expositiva y estructura de adoración; ofrecemos dos horarios para que cada familia elija el que mejor se adapte a su domingo.'
    }
  ]
};
