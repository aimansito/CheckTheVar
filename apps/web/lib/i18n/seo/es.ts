/**
 * Textos para buscadores (español): títulos y descripciones con las búsquedas reales
 * ("quiz de fútbol", "preguntas de fútbol", "adivina el jugador"…) y el contenido de cada juego
 * que Google puede leer. Solo hechos ciertos del juego: no prometer nada que no exista.
 */
const seo = {
  home: {
    title: "Quiz de fútbol online gratis: preguntas y juegos diarios",
    description:
      "Juega gratis al quiz de fútbol de CHECK THE VAR: reto diario de 10 preguntas, adivina el jugador, trayectorias, supervivencia y ligas con amigos. Más de 1.300 preguntas de fútbol.",
    faqTitle: "Preguntas frecuentes",
    faq: [
      {
        q: "¿Qué es CHECK THE VAR?",
        a: "Un quiz de fútbol online. Respondes preguntas de fútbol, pulsas CHECK THE VAR y descubres si es gol confirmado (acierto) o gol anulado (fallo). Cada día hay un reto nuevo y puedes competir en ligas con tus amigos.",
      },
      {
        q: "¿Es gratis?",
        a: "Sí. Sin cuenta puedes jugar el reto diario. Con una cuenta gratis desbloqueas todos los juegos, guardas tus puntos y tu racha y puedes crear ligas.",
      },
      {
        q: "¿De qué son las preguntas de fútbol?",
        a: "Mundiales, Eurocopas, Champions League y Copa de Europa, Balón de Oro y otros premios, fichajes, récords y trayectorias de jugadores. Hay más de 1.300 preguntas y cinco niveles de dificultad.",
      },
      {
        q: "¿Cómo funciona el reto diario?",
        a: "Son 10 preguntas, las mismas para todos, con 20 segundos cada una. Cuanto antes respondas, más puntos; tres aciertos seguidos son un hat-trick con bonus. Al día siguiente hay un reto nuevo.",
      },
      {
        q: "¿Puedo jugar con mis amigos?",
        a: "Sí. Crea una liga privada, pasa el código a tu grupo y competid cada semana en una jornada temática, por puntos o 1 contra 1. También hay un ranking diario del reto.",
      },
      {
        q: "¿Qué juegos de fútbol hay?",
        a: "Reto diario, adivina el jugador, trayectoria, más o menos, supervivencia, contrarreloj y retro, además de las ligas por temporada.",
      },
    ],
  },
  play: {
    title: "Juegos de fútbol online gratis: quiz, trivial y adivina el jugador",
    description:
      "Elige tu juego de fútbol: reto diario, adivina el jugador, trayectoria, más o menos, supervivencia, contrarreloj y retro. Gratis y en el navegador.",
    intro:
      "Juegos de fútbol online para jugar en el navegador, sin descargar nada: preguntas tipo test, adivinar futbolistas por pistas o por su lista de clubes, comparar fichajes y aguantar todo lo posible sin fallar.",
  },
  ranking: {
    title: "Ranking del quiz de fútbol diario",
  },
  leagues: {
    title: "Ligas de fútbol con amigos: quiz por jornadas",
    description:
      "Crea una liga privada de quiz de fútbol con tus amigos: una jornada temática por semana, clasificación por puntos o 1 contra 1 y trofeos al final de la temporada.",
  },
  breadcrumbHome: "Inicio",
  breadcrumbGames: "Juegos",
  aboutTitle: "Cómo se juega",
  faqTitle: "Preguntas frecuentes",
  modes: {
    daily: {
      title: "Reto diario de fútbol: 10 preguntas cada día",
      description:
        "El quiz de fútbol diario: 10 preguntas iguales para todos, 20 segundos por pregunta y un reto nuevo cada día. Gratis y sin registro.",
      intro:
        "El reto diario es un quiz de fútbol de 10 preguntas que cambia cada día y es igual para todos los jugadores. Puedes jugarlo sin cuenta y comparar tu resultado en el ranking del día.",
      points: [
        "10 preguntas de fútbol con 20 segundos cada una.",
        "Más puntos cuanto antes respondas; tres aciertos seguidos son un hat-trick.",
        "Juega cada día para mantener tu racha.",
      ],
      faq: [
        { q: "¿Cada cuánto cambia el reto?", a: "Cada día a medianoche (hora de España) hay 10 preguntas nuevas." },
        { q: "¿Necesito cuenta?", a: "No. Sin cuenta puedes jugar el reto diario; con una cuenta gratis guardas tus puntos y tu racha." },
      ],
    },
    survival: {
      title: "Supervivencia: quiz de fútbol hasta el primer fallo",
      description: "Preguntas de fútbol sin límite, 15 segundos cada una. Un fallo y se acaba. ¿Cuántas seguidas aguantas?",
      intro:
        "En supervivencia respondes preguntas de fútbol una detrás de otra hasta que falles. No hay un número fijo: la partida dura lo que dure tu racha.",
      points: [
        "Preguntas sin límite, 15 segundos cada una.",
        "Al primer gol anulado se acaba la partida.",
        "Elige el nivel: cuanto más alto, más puntos por acierto.",
      ],
      faq: [{ q: "¿Qué pasa si se acaba el tiempo?", a: "Cuenta como fallo y termina la partida." }],
    },
    "time-attack": {
      title: "Contrarreloj: preguntas de fútbol en 90 segundos",
      description: "Responde todas las preguntas de fútbol que puedas en 90 segundos. 10 segundos por pregunta. Los fallos no restan.",
      intro:
        "En contrarreloj tienes 90 segundos para responder todas las preguntas de fútbol que puedas. Velocidad y conocimiento a la vez.",
      points: [
        "90 segundos de partida y 10 segundos por pregunta.",
        "Los fallos no restan puntos, pero gastan tiempo.",
        "Elige el nivel antes de empezar.",
      ],
      faq: [{ q: "¿Restan los fallos?", a: "No restan puntos, pero cada fallo te quita tiempo para la siguiente pregunta." }],
    },
    "higher-lower": {
      title: "Más o menos: ¿qué fichaje de fútbol fue más caro?",
      description: "Compara fichajes de fútbol y adivina cuál costó más. Encadena aciertos hasta que falles.",
      intro:
        "En más o menos comparas dos fichajes de fútbol y eliges cuál fue más caro. Cada acierto suma a tu racha; el primer fallo termina la partida.",
      points: ["Dos fichajes, una pregunta: ¿cuál costó más?", "Encadena aciertos sin fallar.", "Fichajes de distintas épocas y ligas."],
      faq: [{ q: "¿Los precios son oficiales?", a: "Son las cifras de traspaso publicadas, redondeadas en millones de euros." }],
    },
    "guess-player": {
      title: "Adivina el jugador de fútbol con pistas",
      description: "Adivina el futbolista con pistas que se van destapando: nacionalidad, posición, clubes y premios. Cuantas menos pistas uses, más puntos.",
      intro:
        "En adivina el jugador tienes que descubrir qué futbolista es a partir de pistas: de dónde es, en qué posición jugó, por qué clubes pasó o qué premios ganó. Escribe su nombre; vale el apellido o el apodo.",
      points: [
        "5 jugadores por partida.",
        "Cada pista extra reduce el bonus.",
        "Vale el nombre, el apellido o el apodo.",
      ],
      faq: [{ q: "¿Tengo que escribir el nombre completo?", a: "No. Vale el apellido o el apodo con el que se le conoce." }],
    },
    "career-path": {
      title: "Trayectoria: adivina el futbolista por sus clubes",
      description: "Adivina el jugador de fútbol por su lista de clubes. Cada pista es el siguiente club de su carrera. Juego de fútbol gratis.",
      intro:
        "En trayectoria ves los clubes de un futbolista en orden, uno a uno, y tienes que adivinar quién es. Cuanto antes lo aciertes, más bonus te llevas.",
      points: ["5 jugadores por partida.", "Cada pista es el siguiente club de su carrera.", "Acierta pronto para llevarte el bonus."],
      faq: [{ q: "¿Se cuentan las cesiones?", a: "Sí: aparecen en su trayectoria, marcadas como cesión." }],
    },
    retro: {
      title: "Quiz de fútbol retro: finales y campeones antes de 1995",
      description: "Preguntas de fútbol antiguo: Mundiales, Copas de Europa, goleadores y campeones de antes de 1995.",
      intro:
        "El modo retro es un quiz de fútbol de historia: 10 preguntas sobre finales, goles y campeones de antes de 1995, para los que se acuerdan de todo.",
      points: ["10 preguntas, 20 segundos cada una.", "Mundiales, Eurocopas y Copas de Europa antiguas.", "Pensado para los más futboleros."],
      faq: [{ q: "¿De qué años son las preguntas?", a: "De competiciones jugadas antes de 1995." }],
    },
    grid: {
      title: "Grid de fútbol diario: adivina el jugador por club, país y premios",
      description:
        "El Grid de fútbol de cada día: una cuadrícula de 3×3 en la que nombras a jugadores que cumplan fila y columna (club, país o premio). 9 intentos.",
      intro:
        "El Grid es un juego de fútbol diario: una cuadrícula de 3×3 con clubes en las filas y clubes, países o premios en las columnas. En cada casilla tienes que nombrar a un jugador que cumpla las dos condiciones, por ejemplo uno que jugara en el Real Madrid y en el Milan.",
      points: [
        "Un Grid nuevo cada día, igual para todos.",
        "9 intentos para rellenar 9 casillas; no se puede repetir jugador.",
        "Al terminar ves las respuestas posibles y qué porcentaje eligió a tu jugador.",
      ] as string[],
      faq: [
        { q: "¿Cuántos intentos tengo?", a: "Nueve. Un fallo gasta un intento, pero la casilla sigue abierta para probar con otro jugador." },
        { q: "¿Qué jugadores valen?", a: "Los que aparecen en el buscador. Solo están los jugadores con su trayectoria completa en nuestra base de datos." },
      ] as { q: string; a: string }[],
    },
  } as Record<string, { title: string; description: string; intro: string; points: string[]; faq: { q: string; a: string }[] }>,
  topicsIndex: {
    title: "Preguntas de fútbol con respuestas: trivial por temas",
    description:
      "Preguntas de fútbol con respuestas para jugar con amigos: Mundial, Champions League, Eurocopa, Balón de Oro, fichajes y leyendas. Y después, ponte a prueba en el quiz.",
    h1: "Preguntas de fútbol con respuestas",
    intro:
      "Preguntas de trivial de fútbol con su respuesta y un dato curioso, ordenadas por temas. Úsalas para un concurso con amigos, para repasar o para calentar antes de jugar el quiz diario de CHECK THE VAR.",
    count: "{n} preguntas",
  },
  topicLabels: {
    showAnswer: "Ver respuesta",
    answer: "Respuesta",
    playTitle: "¿Te atreves con preguntas nuevas?",
    playText: "En el juego las preguntas son otras, cambian cada día y tienes 20 segundos para responder.",
    playCta: "Jugar ahora",
    moreTopics: "Más preguntas de fútbol",
  },
  topics: {
    mundial: {
      title: "Preguntas del Mundial con respuestas: trivial de la Copa del Mundo",
      description: "20 preguntas sobre los Mundiales de fútbol con respuesta: campeones, finales, goleadores y anfitriones. Trivial del Mundial para jugar con amigos.",
      h1: "Preguntas del Mundial con respuestas",
      intro: "Campeones, finales, goleadores y anécdotas de la Copa del Mundo, desde 1930 hasta hoy. Cada pregunta tiene su respuesta y un dato de la final.",
    },
    champions: {
      title: "Preguntas de la Champions League con respuestas",
      description: "20 preguntas de la Champions League y la Copa de Europa con respuesta: campeones, finales y goleadores. Trivial de la Champions.",
      h1: "Preguntas de la Champions League con respuestas",
      intro: "Finales, campeones y goleadores de la Copa de Europa y la Champions League. Cada pregunta tiene su respuesta y el resultado de la final.",
    },
    eurocopa: {
      title: "Preguntas de la Eurocopa con respuestas: trivial de la Euro",
      description: "20 preguntas sobre la Eurocopa con respuesta: campeones, finales y goleadores de cada edición. Trivial de la Euro para jugar con amigos.",
      h1: "Preguntas de la Eurocopa con respuestas",
      intro: "Campeones, finales y goleadores de la Eurocopa desde 1960. Cada pregunta tiene su respuesta y un dato de la final.",
    },
    "balon-de-oro": {
      title: "Preguntas del Balón de Oro con respuestas",
      description: "20 preguntas sobre el Balón de Oro, la Bota de Oro y los premios FIFA con respuesta. ¿Sabes quién ganó cada año?",
      h1: "Preguntas del Balón de Oro con respuestas",
      intro: "Ganadores del Balón de Oro, la Bota de Oro y los premios de la FIFA. Cada pregunta tiene su respuesta y el dato del premio.",
    },
    fichajes: {
      title: "Preguntas de fichajes de fútbol con respuestas",
      description: "20 preguntas sobre fichajes de fútbol con respuesta: de qué club llegó cada jugador y cuánto costó. Trivial de fichajes.",
      h1: "Preguntas de fichajes de fútbol con respuestas",
      intro: "Los grandes fichajes del fútbol: de qué club llegó cada jugador, en qué año y por cuánto. Cada pregunta tiene su respuesta.",
    },
    leyendas: {
      title: "Preguntas sobre leyendas del fútbol con respuestas",
      description: "20 preguntas sobre leyendas del fútbol con respuesta: trayectorias, clubes y selecciones de los grandes jugadores de la historia.",
      h1: "Preguntas sobre leyendas del fútbol",
      intro: "Clubes, selecciones y carreras de los grandes jugadores de la historia del fútbol. Cada pregunta tiene su respuesta y un dato.",
    },
  } as Record<string, { title: string; description: string; h1: string; intro: string }>,
  ogTitleA: "¿Sabes de fútbol?",
  ogTitleB: "Que lo diga el VAR.",
  ogModes: "Reto diario · Adivina el jugador · Supervivencia · Ligas con amigos",
};

export default seo;
export type SeoTexts = typeof seo;
