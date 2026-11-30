import type { SeoTexts } from "./es";

/** Textos para buscadores (português do Brasil): "quiz de futebol", "perguntas de futebol"… */
const seo: SeoTexts = {
  home: {
    title: "Quiz de futebol online grátis: perguntas e jogos diários",
    description:
      "Jogue grátis o quiz de futebol do CHECK THE VAR: desafio diário de 10 perguntas, adivinhe o jogador, trajetória, sobrevivência e ligas com amigos. Mais de 1.300 perguntas de futebol.",
    faqTitle: "Perguntas frequentes",
    faq: [
      {
        q: "O que é o CHECK THE VAR?",
        a: "Um quiz de futebol online. Você responde perguntas de futebol, aperta CHECK THE VAR e descobre se o gol foi confirmado (acerto) ou anulado (erro). Todo dia tem um desafio novo e você pode disputar ligas com seus amigos.",
      },
      {
        q: "É grátis?",
        a: "Sim. Sem conta você pode jogar o desafio diário. Com uma conta grátis você libera todos os jogos, guarda seus pontos e sua sequência e pode criar ligas.",
      },
      {
        q: "Sobre o que são as perguntas de futebol?",
        a: "Copas do Mundo, Eurocopas, Champions League e Copa dos Campeões, Bola de Ouro e outros prêmios, transferências, recordes e trajetórias de jogadores. São mais de 1.300 perguntas e cinco níveis de dificuldade.",
      },
      {
        q: "Como funciona o desafio diário?",
        a: "São 10 perguntas, iguais para todos, com 20 segundos cada. Quanto mais rápido você responder, mais pontos; três acertos seguidos são um hat-trick com bônus. No dia seguinte tem um desafio novo.",
      },
      {
        q: "Posso jogar com meus amigos?",
        a: "Sim. Crie uma liga privada, passe o código para sua turma e disputem toda semana uma rodada temática, por pontos ou 1 contra 1. Também tem um ranking diário do desafio.",
      },
      {
        q: "Quais jogos de futebol existem?",
        a: "Desafio diário, adivinhe o jogador, trajetória, mais ou menos, sobrevivência, contra o relógio e retrô, além das ligas por temporada.",
      },
    ],
  },
  play: {
    title: "Jogos de futebol online grátis: quiz e adivinhe o jogador",
    description:
      "Escolha seu jogo de futebol: desafio diário, adivinhe o jogador, trajetória, mais ou menos, sobrevivência, contra o relógio e retrô. Grátis, no navegador.",
    intro:
      "Jogos de futebol para jogar no navegador, sem baixar nada: perguntas de múltipla escolha, adivinhar jogadores por pistas ou pela lista de clubes, comparar transferências e aguentar o máximo possível sem errar.",
  },
  ranking: {
    title: "Ranking do quiz de futebol diário",
  },
  leagues: {
    title: "Ligas de quiz de futebol com amigos",
    description:
      "Crie uma liga privada de quiz de futebol com seus amigos: uma rodada temática por semana, classificação por pontos ou 1 contra 1 e troféus no fim da temporada.",
  },
  breadcrumbHome: "Início",
  breadcrumbGames: "Jogos",
  aboutTitle: "Como jogar",
  faqTitle: "Perguntas frequentes",
  modes: {
    daily: {
      title: "Desafio diário de futebol: 10 perguntas todo dia",
      description:
        "O quiz de futebol diário: 10 perguntas iguais para todos, 20 segundos por pergunta e um desafio novo todo dia. Grátis e sem cadastro.",
      intro:
        "O desafio diário é um quiz de futebol de 10 perguntas que muda todo dia e é igual para todos os jogadores. Você pode jogar sem conta e comparar seu resultado no ranking do dia.",
      points: [
        "10 perguntas de futebol com 20 segundos cada.",
        "Mais pontos quanto mais rápido você responder; três acertos seguidos são um hat-trick.",
        "Jogue todo dia para manter sua sequência.",
      ],
      faq: [
        { q: "De quanto em quanto tempo o desafio muda?", a: "Todo dia à meia-noite (horário da Espanha) chegam 10 perguntas novas." },
        { q: "Preciso de conta?", a: "Não. Sem conta você joga o desafio diário; com uma conta grátis guarda seus pontos e sua sequência." },
      ],
    },
    survival: {
      title: "Sobrevivência: quiz de futebol até o primeiro erro",
      description: "Perguntas de futebol sem limite, 15 segundos cada. Errou, acabou. Quantas seguidas você aguenta?",
      intro:
        "Na sobrevivência você responde perguntas de futebol uma atrás da outra até errar. Não há um número fixo: a partida dura o quanto durar sua sequência.",
      points: ["Perguntas sem limite, 15 segundos cada.", "No primeiro gol anulado, a partida termina.", "Escolha o nível: quanto mais alto, mais pontos por acerto."],
      faq: [{ q: "E se o tempo acabar?", a: "Conta como erro e a partida termina." }],
    },
    "time-attack": {
      title: "Contra o relógio: perguntas de futebol em 90 segundos",
      description: "Responda todas as perguntas de futebol que conseguir em 90 segundos. 10 segundos por pergunta. Erros não tiram pontos.",
      intro: "No contra o relógio você tem 90 segundos para responder todas as perguntas de futebol que conseguir. Velocidade e conhecimento ao mesmo tempo.",
      points: ["90 segundos de partida e 10 segundos por pergunta.", "Erros não tiram pontos, mas gastam tempo.", "Escolha o nível antes de começar."],
      faq: [{ q: "Os erros tiram pontos?", a: "Não, mas cada erro gasta tempo da próxima pergunta." }],
    },
    "higher-lower": {
      title: "Mais ou menos: qual transferência de futebol foi mais cara?",
      description: "Compare transferências de futebol e adivinhe qual custou mais. Emende acertos até errar.",
      intro:
        "No mais ou menos você compara duas transferências de futebol e escolhe qual foi mais cara. Cada acerto soma na sua sequência; o primeiro erro termina a partida.",
      points: ["Duas transferências, uma pergunta: qual custou mais?", "Emende acertos sem errar.", "Transferências de várias épocas e ligas."],
      faq: [{ q: "Os valores são oficiais?", a: "São os valores de transferência publicados, arredondados em milhões de euros." }],
    },
    "guess-player": {
      title: "Adivinhe o jogador de futebol com pistas",
      description: "Adivinhe o jogador de futebol com pistas reveladas aos poucos: nacionalidade, posição, clubes e prêmios. Quanto menos pistas usar, mais pontos.",
      intro:
        "No adivinhe o jogador você precisa descobrir quem é o jogador a partir de pistas: de onde ele é, em que posição jogou, por quais clubes passou ou quais prêmios ganhou. Escreva o nome; vale o sobrenome ou o apelido.",
      points: ["5 jogadores por partida.", "Cada pista extra reduz o bônus.", "Vale o nome, o sobrenome ou o apelido."],
      faq: [{ q: "Preciso escrever o nome completo?", a: "Não. Vale o sobrenome ou o apelido pelo qual ele é conhecido." }],
    },
    "career-path": {
      title: "Trajetória: adivinhe o jogador pelos clubes",
      description: "Adivinhe o jogador de futebol pela lista de clubes. Cada pista é o próximo clube da carreira. Jogo de futebol grátis.",
      intro:
        "Na trajetória você vê os clubes de um jogador em ordem, um por um, e precisa adivinhar quem é. Quanto antes acertar, mais bônus você leva.",
      points: ["5 jogadores por partida.", "Cada pista é o próximo clube da carreira.", "Acerte cedo para levar o bônus."],
      faq: [{ q: "Os empréstimos contam?", a: "Sim: aparecem na trajetória, marcados como empréstimo." }],
    },
    retro: {
      title: "Quiz de futebol retrô: finais e campeões antes de 1995",
      description: "Perguntas de futebol antigo: Copas do Mundo, Copas dos Campeões, artilheiros e campeões de antes de 1995.",
      intro: "O modo retrô é um quiz de história do futebol: 10 perguntas sobre finais, gols e campeões de antes de 1995, para quem lembra de tudo.",
      points: ["10 perguntas, 20 segundos cada.", "Copas do Mundo, Eurocopas e Copas dos Campeões antigas.", "Feito para os mais boleiros."],
      faq: [{ q: "De que anos são as perguntas?", a: "De competições disputadas antes de 1995." }],
    },
    grid: {
      title: "Grid de futebol",
      description: "Diga um jogador que cumpra a linha e a coluna. Em breve.",
      intro: "Em breve.",
      points: [],
      faq: [],
    },
  },
  ogTitleA: "Manja de futebol?",
  ogTitleB: "Que o VAR decida.",
  ogModes: "Desafio diário · Adivinhe o jogador · Sobrevivência · Ligas com amigos",
};

export default seo;
