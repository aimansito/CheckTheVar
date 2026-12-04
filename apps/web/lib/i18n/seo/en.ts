import type { SeoTexts } from "./es";

/** Search texts (English): "football quiz", "soccer trivia", "guess the footballer"… */
const seo: SeoTexts = {
  home: {
    title: "Free online football quiz: daily trivia and games",
    description:
      "Play the free CHECK THE VAR football quiz: a daily 10-question challenge, guess the player, career path, survival and leagues with friends. Over 1,300 football trivia questions.",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        q: "What is CHECK THE VAR?",
        a: "An online football quiz. You answer football trivia questions, hit CHECK THE VAR and find out if the goal is confirmed (correct) or disallowed (wrong). There's a new challenge every day and you can compete in leagues with your friends.",
      },
      {
        q: "Is it free?",
        a: "Yes. Without an account you can play the daily challenge. With a free account you unlock every game, keep your points and streak, and can create leagues.",
      },
      {
        q: "What are the football questions about?",
        a: "World Cups, the Euros, the Champions League and European Cup, the Ballon d'Or and other awards, transfers, records and player careers. There are over 1,300 questions and five difficulty levels.",
      },
      {
        q: "How does the daily challenge work?",
        a: "It's 10 questions, the same for everyone, with 20 seconds each. The faster you answer, the more points; three in a row is a hat-trick with a bonus. There's a new challenge the next day.",
      },
      {
        q: "Can I play with my friends?",
        a: "Yes. Create a private league, share the code with your group and compete every week in a themed matchday, on points or head to head. There's also a daily ranking for the challenge.",
      },
      {
        q: "Which football games are there?",
        a: "Daily challenge, guess the player, career path, higher or lower, survival, time attack and retro, plus season-long leagues.",
      },
    ],
  },
  play: {
    title: "Free online football games: quiz, trivia and guess the player",
    description:
      "Pick your football game: daily challenge, guess the player, career path, higher or lower, survival, time attack and retro. Free, in your browser.",
    intro:
      "Football games to play in your browser, nothing to download: multiple-choice soccer trivia, guessing footballers from clues or from their list of clubs, comparing transfer fees and lasting as long as you can without a miss.",
  },
  ranking: {
    title: "Daily football quiz ranking",
  },
  leagues: {
    title: "Football quiz leagues with friends",
    description:
      "Create a private football quiz league with your friends: a themed matchday every week, a table on points or head to head, and trophies at the end of the season.",
  },
  breadcrumbHome: "Home",
  breadcrumbGames: "Games",
  aboutTitle: "How to play",
  faqTitle: "Frequently asked questions",
  modes: {
    daily: {
      title: "Daily football quiz: 10 questions every day",
      description:
        "The daily football quiz: 10 questions, the same for everyone, 20 seconds each and a new challenge every day. Free, no sign-up needed.",
      intro:
        "The daily challenge is a 10-question football quiz that changes every day and is the same for every player. You can play it without an account and compare your score in the daily ranking.",
      points: [
        "10 football questions with 20 seconds each.",
        "More points the faster you answer; three in a row is a hat-trick.",
        "Play every day to keep your streak.",
      ],
      faq: [
        { q: "How often does the challenge change?", a: "Every day at midnight (Spanish time) there are 10 new questions." },
        { q: "Do I need an account?", a: "No. You can play the daily challenge without one; with a free account you keep your points and streak." },
      ],
    },
    survival: {
      title: "Survival: football quiz until your first miss",
      description: "Unlimited football questions, 15 seconds each. One miss and it's over. How many in a row can you get?",
      intro:
        "In survival you answer football questions one after another until you get one wrong. There's no fixed number: the game lasts as long as your streak.",
      points: ["Unlimited questions, 15 seconds each.", "The first disallowed goal ends the game.", "Choose your level: the higher it is, the more points per correct answer."],
      faq: [{ q: "What happens if time runs out?", a: "It counts as a miss and the game ends." }],
    },
    "time-attack": {
      title: "Time attack: football trivia in 90 seconds",
      description: "Answer as many football questions as you can in 90 seconds. 10 seconds per question. Misses don't cost points.",
      intro: "In time attack you have 90 seconds to answer as many football questions as you can. Speed and knowledge at the same time.",
      points: ["90 seconds per game and 10 seconds per question.", "Misses don't cost points, but they cost time.", "Choose your level before you start."],
      faq: [{ q: "Do misses cost points?", a: "No, but every miss uses up time for the next question." }],
    },
    "higher-lower": {
      title: "Higher or lower: which football transfer cost more?",
      description: "Compare football transfers and guess which one cost more. Keep going until you miss.",
      intro:
        "In higher or lower you compare two football transfers and choose which one was more expensive. Every correct answer adds to your streak; the first miss ends the game.",
      points: ["Two transfers, one question: which cost more?", "Chain correct answers without a miss.", "Transfers from different eras and leagues."],
      faq: [{ q: "Are the fees official?", a: "They're the published transfer fees, rounded to millions of euros." }],
    },
    "guess-player": {
      title: "Guess the footballer from clues",
      description: "Guess the football player from clues revealed one by one: nationality, position, clubs and awards. The fewer clues you use, the more points.",
      intro:
        "In guess the player you have to work out which footballer it is from clues: where he's from, the position he played, the clubs he played for or the awards he won. Type his name; the surname or nickname is fine.",
      points: ["5 players per game.", "Every extra clue reduces the bonus.", "The full name, surname or nickname all count."],
      faq: [{ q: "Do I need to type the full name?", a: "No. The surname or the nickname he's known by is fine." }],
    },
    "career-path": {
      title: "Career path: guess the footballer from his clubs",
      description: "Guess the football player from his list of clubs. Each clue is the next club in his career. Free football game.",
      intro:
        "In career path you see a footballer's clubs in order, one by one, and have to guess who it is. The sooner you get it, the bigger the bonus.",
      points: ["5 players per game.", "Each clue is the next club in his career.", "Guess early to keep the bonus."],
      faq: [{ q: "Are loans included?", a: "Yes: they appear in the career path, marked as loans." }],
    },
    retro: {
      title: "Retro football quiz: finals and champions before 1995",
      description: "Old-school football questions: World Cups, European Cups, scorers and champions from before 1995.",
      intro: "Retro is a football history quiz: 10 questions about finals, goals and champions from before 1995, for those who remember everything.",
      points: ["10 questions, 20 seconds each.", "Old World Cups, Euros and European Cups.", "Made for true football fans."],
      faq: [{ q: "Which years are the questions about?", a: "Competitions played before 1995." }],
    },
    grid: {
      title: "Daily football grid: guess players by club, country and awards",
      description:
        "Today's football grid: a 3×3 board where you name players who match the row and the column (club, country or award). 9 guesses.",
      intro:
        "The grid is a daily football game: a 3×3 board with clubs on the rows and clubs, countries or awards on the columns. In each square you have to name a player who meets both conditions, for example one who played for Real Madrid and Milan.",
      points: [
        "A new grid every day, the same for everyone.",
        "9 guesses to fill 9 squares; you can't repeat a player.",
        "When you finish you see the possible answers and what percentage picked your player.",
      ],
      faq: [
        { q: "How many guesses do I get?", a: "Nine. A miss uses a guess, but the square stays open so you can try another player." },
        { q: "Which players count?", a: "The ones in the search box. Only players with their full career in our database are included." },
      ],
    },
  },
  topicsIndex: {
    title: "Football quiz questions and answers by topic",
    description:
      "Football trivia questions and answers to play with friends: World Cup, Champions League, Euros, Ballon d'Or, transfers and legends. Then test yourself in the quiz.",
    h1: "Football quiz questions and answers",
    intro:
      "Football trivia questions with their answer and a fun fact, sorted by topic. Use them for a quiz night with friends, to brush up, or to warm up before playing the CHECK THE VAR daily quiz.",
    count: "{n} questions",
  },
  topicLabels: {
    showAnswer: "Show answer",
    answer: "Answer",
    playTitle: "Up for some new questions?",
    playText: "In the game the questions are different, they change every day and you get 20 seconds to answer.",
    playCta: "Play now",
    moreTopics: "More football questions",
  },
  topics: {
    mundial: {
      title: "World Cup quiz questions and answers",
      description: "20 World Cup quiz questions with answers: winners, finals, top scorers and hosts. World Cup trivia to play with friends.",
      h1: "World Cup quiz questions and answers",
      intro: "Winners, finals, top scorers and stories from the World Cup, from 1930 to today. Every question has its answer and a fact about the final.",
    },
    champions: {
      title: "Champions League quiz questions and answers",
      description: "20 Champions League and European Cup quiz questions with answers: winners, finals and scorers. Champions League trivia.",
      h1: "Champions League quiz questions and answers",
      intro: "Finals, winners and scorers from the European Cup and the Champions League. Every question has its answer and the result of the final.",
    },
    eurocopa: {
      title: "Euros quiz questions and answers",
      description: "20 European Championship quiz questions with answers: winners, finals and scorers of every edition. Euros trivia to play with friends.",
      h1: "Euros quiz questions and answers",
      intro: "Winners, finals and scorers from the European Championship since 1960. Every question has its answer and a fact about the final.",
    },
    "balon-de-oro": {
      title: "Ballon d'Or quiz questions and answers",
      description: "20 quiz questions about the Ballon d'Or, the Golden Shoe and the FIFA awards, with answers. Do you know who won each year?",
      h1: "Ballon d'Or quiz questions and answers",
      intro: "Winners of the Ballon d'Or, the Golden Shoe and the FIFA awards. Every question has its answer and a fact about the award.",
    },
    fichajes: {
      title: "Football transfer quiz questions and answers",
      description: "20 football transfer quiz questions with answers: which club each player joined from and how much he cost. Transfer trivia.",
      h1: "Football transfer quiz questions and answers",
      intro: "Football's big transfers: which club each player came from, in which year and for how much. Every question has its answer.",
    },
    leyendas: {
      title: "Football legends quiz questions and answers",
      description: "20 quiz questions about football legends with answers: the careers, clubs and national teams of the greatest players in history.",
      h1: "Football legends quiz questions",
      intro: "Clubs, national teams and careers of the greatest players in football history. Every question has its answer and a fact.",
    },
  },
  ogTitleA: "Know your football?",
  ogTitleB: "Let the VAR decide.",
  ogModes: "Daily challenge · Guess the player · Survival · Leagues with friends",
};

export default seo;
