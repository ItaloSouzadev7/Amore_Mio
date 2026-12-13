const WHATSAPP_NUMBER = '';
const SHARE_MESSAGE = 'Mo, entrei no Quarto da Selene 🌙❤️';
const FINAL_MESSAGE = `Fiz esse cantinho pensando na gente, Selene.

Lembra quando vc me contou como seria o quarto dos seus sonhos?

A cama bem grande, sua penteadeira toda de vidro, o guarda roupa espelhado, o closet, a Alexa, a TV gigante e até a luminária do lado da cama.

Eu guardei cada detalhe, mo.

Imaginei a gente disputando o cobertor, escolhendo um filme e madrugando no jogo. Até deixei a manete branca do seu lado.

Por enquanto eu consigo te mostrar o nosso quarto assim. Um dia, se Deus permitir, quero abrir essa porta de verdade pra gente.

Boa noite, luz da minha noite.

Com carinho, seu Italo. 🌙❤️`;

const LOVE_LETTER = [
  'Mo, eu queria fazer alguma coisa pra te impressionar, alguma coisa diferente, que fosse só sua.',
  'Então resolvi transformar um pouquinho da sua imaginação em realidade, mesmo que por enquanto seja através de uma tela.',
  'Enquanto eu fazia cada detalhe desse quarto, ficava imaginando sua reação, seu sorriso e até as coisas que vc provavelmente ia falar kkkkk.',
  'E sabe o que é mais engraçado?',
  'É que eu nunca te abracei, nunca segurei sua mão, nunca olhei nos seus olhos pessoalmente e, mesmo assim, vc já consegue deixar meus dias mais bonitos.',
  'Gosto de ouvir sobre suas coisas, seus sonhos, suas vontades e até suas pequenas implicâncias. Gosto de conhecer cada pedacinho de quem vc é.',
  'Ainda tem tanta coisa que eu quero descobrir sobre vc, tanta conversa que quero ter e tanta risada que quero dividir.',
  'Não sei o que o futuro reserva pra gente, mas confesso que tenho muita vontade de descobrir.',
  'E espero que um dia eu possa fazer alguma coisa pra te impressionar de novo, só que dessa vez estando pertinho de vc, pra não precisar imaginar o seu sorriso.',
  'Pra poder ver ele.',
  'Por enquanto, deixo aqui um pedacinho do carinho que tenho por vc, feito do meu jeitinho, com algumas linhas de código e muita vontade de te fazer feliz.',
  'Eu gosto muito de vc, Alicia. ❤️',
  'Minha Selene, minha luz da noite. 🌙',
];
const LAST_QUESTION = 'Mas e aí, mo... consegui te impressionar? 🥹❤️';

// Centro, dimensões da área de toque, posição da câmera e ação.
function destinations(s, a, fx) {
  const spot = (text, center, size, eye, run) => ({ text, center, size, eye, run });
  return {
    caixa_som: spot(
      'Quando a sua chegar, a primeira música é por minha conta tá',
      [4.54, 1.05, -3.36],
      [0.44, 0.59, 0.53],
      [4.22, 1.34, -1.97],
      () =>
        a.playSpeakerSong(() => fx.message('Mo, não consegui tocar a música. Toca de novo pra tentar.')),
    ),
    pc_gamer: spot(
      'Teu cantinho pronto pra gente madrugar jogando e rindo junto, mo',
      [3.67, 1.23, -3.46],
      [1.37, 1, 0.83],
      [3.63, 1.54, -1.3],
      () => {
        s.boost = true;
        a.playPC();
      },
    ),
    manetes: spot(
      'A branca já é sua mo, pra vc jogar comigo',
      [2.38, 0.87, -3.21],
      [0.56, 0.25, 0.44],
      [2.08, 1.52, -2.26],
      () => {
        fx.bounce(s.controls.position, 'y', 0.143);
        a.playControllers();
      },
    ),
    cama: spot(
      'Só falta vc nela mesmo amor',
      [-3.79, 0.68, -1.65],
      [2.24, 1.26, 2.18],
      [-1.04, 1.56, -1.32],
      () => {
        fx.bounce(s.bedding.position, 'y', 0.055);
        a.playBed();
      },
    ),
    esmaltes: spot(
      'Quero ver vc testando todos mo',
      [-4.4, 0.98, 1.44],
      [0.341, 0.339, 0.54],
      [-3.36, 1.49, 1.36],
      () => {
        fx.bounce(s.polish.position, 'y', 0.079);
        a.playNailPolish();
      },
    ),
    janela_lua: spot(
      'Minha Selene, luz da minha noite',
      [0, 1.98, -3.92],
      [3.72, 2.17, 0.15],
      [0, 1.58, -2.54],
      () => {
        a.playWindow();
        fx.bounce(s.moonGlow.material, 'opacity', 0.32);
      },
    ),
    moto: spot(
      'Um dia eu te busco e te trago de volta pra porta de casa tá',
      [4.7, 1.39, 2.07],
      [0.61, 0.656, 1.31],
      [3.19, 1.63, 1.94],
      () => {
        a.playMotorcycle();
        fx.bounce(s.bike.rotation, 'y', 0.57);
      },
    ),
    roupinhas: spot(
      'Ele também faz parte do seu brilho mo',
      [-2.95, 0.77, 3.53],
      [0.76, 0.519, 0.49],
      [-2.95, 1.38, 2.45],
      () => {
        fx.bounce(s.clothes.position, 'y', 0.163);
        fx.bounce(s.clothes.rotation, 'y', 0.43);
        a.playClothes();
      },
    ),
    penteadeira: spot(
      'Toda de vidro do jeitinho que vc me falou mo, eu lembro de tudo viu',
      [-4.65, 1.27, 1],
      [0.79, 1.81, 1.59],
      [-2.44, 1.48, 0.93],
      () => fx.vanity(),
    ),
    guarda_roupa: spot(
      'Todo espelhado pra vc ver a mulher linda que eu vejo todo dia',
      [-2.95, 1.47, 1.872],
      [2, 2.96, 0.14],
      [-2.95, 1.51, -0.04],
      () => fx.open(),
    ),
    closet: spot(
      'E eu ainda fiz questão de deixar um espaço pras suas comprinhas mo kkkkk',
      [-2.95, 1.39, 2.25],
      [1.84, 2.73, 0.41],
      [-2.95, 1.51, 2.34],
      () => fx.open(),
    ),
    alexa: spot(
      'Alexa, deixa o nosso quarto do jeitinho que o amor da minha vida gosta',
      [4.62, 0.799, 0.143],
      [0.42, 0.423, 0.46],
      [3.4, 1.22, 0.21],
      () => {
        s.romantic = !s.romantic;
        a.playDiscover();
        fx.mood();
      },
    ),
    tv: spot(
      'Escolhe o filme mo, eu fico responsável pelo carinho',
      [4.73, 1.61, -0.84],
      [0.33, 1.27, 2.04],
      [1.51, 1.46, -0.84],
      () => {
        s.tvOn = !s.tvOn;
        fx.mood();
      },
    ),
    abajur: spot('', [-4.56, 0.963, -0.23], [0.59, 0.81, 0.524], [-1.37, 1.36, 0.58], () => {
      s.night = !s.night;
      a.playLampSwitch(!s.night);
      a.dimForEnding(s.night);
      fx.mood();
    }),
  };
}
