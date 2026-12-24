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
  addressFull: 'Leopoldo Chávez y Francisco Campos, sector Guamaní - Cornejo · Quito',
  sectorLabel: 'Iglesia Bautista Soberano Señor',
  coordinatesLabel: '-0.3263, -78.5592',
  latitude: -0.3262868,
  longitude: -78.5592133,
  googleMapsUrl: 'https://maps.app.goo.gl/rHErApan2rfUk6YG8',
  googleDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=-0.3262868,-78.5592133',
  wazeUrl: 'https://waze.com/ul?ll=-0.3262868,-78.5592133&navigate=yes',
  googleEmbedUrl:
    'https://maps.google.com/maps?q=Iglesia+Bautista+Soberano+Se%C3%B1or,@-0.3262868,-78.5592133&hl=es&z=16&output=embed',
  transportGuides: [
    {
      id: 'car',
      label: 'En auto o taxi',
      summary: 'Acceso directo desde la Av. Mariscal Sucre o la Av. Pedro Vicente Maldonado hacia Guamaní - Cornejo.',
      estimatedNote: 'Referencia clave: Gasolinera Petroecuador (Av. Mariscal Sucre y Leopoldo Chávez)',
      steps: [
        {
          title: 'Por la Av. Mariscal Sucre (Gasolinera Petroecuador)',
          detail: 'Avanza hasta la Gasolinera Petroecuador en la esquina de Av. Mariscal Sucre y Leopoldo Chávez (a 350 m del templo) e ingresa hacia el oeste por Leopoldo Chávez hasta Francisco Campos.'
        },
        {
          title: 'Desde el sur (Retén Policial de Guamaní)',
          detail: 'Pasando el Retén de Guamaní (UPC), sube hacia el norte por la Av. Mariscal Sucre aproximadamente 700 m hasta la gasolinera y gira a la izquierda en Leopoldo Chávez.'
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
      summary: 'Conexión directa mediante el corredor Ecovía Sur y rutas urbanas sobre la Av. Mariscal Sucre.',
      estimatedNote: 'Paradas cercanas: Ecovía Caupicho o Santo Tomás (sector Teojama)',
      steps: [
        {
          title: 'Corredor Ecovía Sur (Paradas Caupicho o Santo Tomás)',
          detail: 'Desciende en la parada Caupicho (San José de Guamaní) o en Santo Tomás (diagonal a Teojama Comercial) sobre la Av. Pedro Vicente Maldonado.'
        },
        {
          title: 'Buses hacia Guamaní - Av. Mariscal Sucre',
          detail: 'Aborda un bus local o taxi hacia la Av. Mariscal Sucre y solicita parada en la Gasolinera Petroecuador (esquina de Leopoldo Chávez) o en El Palacio del Bolón.'
        },
        {
          title: 'Tramo final caminando',
          detail: 'Desde la Gasolinera Petroecuador en la Av. Mariscal Sucre, el recorrido a pie por Leopoldo Chávez hacia el oeste toma alrededor de 4 minutos.'
        }
      ]
    },
    {
      id: 'walk',
      label: 'Referencias locales',
      summary: 'Puntos clave en el sector Guamaní - Cornejo para ubicar rápidamente el templo.',
      estimatedNote: 'Explora todos estos puntos directamente en el Mapa 3D',
      steps: [
        {
          title: 'Gasolinera Petroecuador y Retén de Guamaní',
          detail: 'La gasolinera en Av. Mariscal Sucre y Leopoldo Chávez está a 350 m al este; el Retén Policial de Guamaní (UPC) se ubica a 780 m al sureste.'
        },
        {
          title: 'Escuela María Isabel Ruilova y Camal Metropolitano',
          detail: 'Si vienes desde la zona norte o alta de Guamaní, la Escuela María Isabel Ruilova queda a 410 m al noroeste de la esquina de Leopoldo Chávez y Francisco Campos.'
        },
        {
          title: 'Centro de Salud Tipo C y recepción en puerta',
          detail: 'Al cruzar la Av. Maldonado se ubica el Centro de Salud Guamaní Tipo C. Al llegar al templo, nuestro equipo de bienvenida te recibe en la puerta principal.'
        }
      ]
    }
  ],
  landmarks: [
    {
      id: 'lm-gasolinera',
      title: 'Gasolinera Petroecuador (350 m)',
      detail: 'Sobre la Av. Mariscal Sucre, esquina con Leopoldo Chávez: el punto más directo para girar hacia el templo.'
    },
    {
      id: 'lm-reten',
      title: 'Retén Policial de Guamaní (780 m)',
      detail: 'Referencia conocida sobre la Av. Mariscal Sucre al sur del sector, junto a la Plazoleta de Guamaní.'
    },
    {
      id: 'lm-ecovia',
      title: 'Paradas Ecovía Caupicho y Santo Tomás',
      detail: 'Acceso desde la Av. Pedro Vicente Maldonado y el Centro de Salud Guamaní Tipo C.'
    }
  ],
  firstVisitHighlights: [
    {
      id: 'fv-time',
      icon: 'clock',
      title: 'Duración aproximada',
      description: 'Nuestros servicios dominicales duran alrededor de 2 horas, combinando alabanza bíblica, lectura y predicación expositiva.'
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
      question: '¿Necesito registrarme antes de asistir a una reunión?',
      answer: 'No necesitas registro previo ni entrada. Puedes llegar directamente a cualquiera de nuestras reuniones presenciales o acompañarnos en las reuniones por Zoom según los horarios semanales publicados arriba.'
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
      question: '¿Cuál es la diferencia entre los dos servicios dominicales?',
      answer: 'Ambos servicios comparten la misma enseñanza bíblica expositiva y estructura de adoración; ofrecemos dos horarios para que cada familia elija el que mejor se adapte a su domingo.'
    }
  ]
};
