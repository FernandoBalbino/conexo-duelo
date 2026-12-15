// Roteiro do vídeo: uma fala por cena (public/voice/sN.mp3) e as marcas onde cada animação entra.
// "a|b" = alternativas para achar o trecho na transcrição. [excited]/[laughs] são marcações do Eleven v4.
export const SCENES: { id: string; text: string; cues: Record<string, string> }[] = [
  {
    id: 's1',
    text: '[excited] Fala, turma! Bem-vindos ao Conexo Duelo! É o Conexo que vocês já conhecem, só que em duplas, uma contra a outra. E quem não está duelando também joga: vira plateia e aposta fichas na dupla favorita!',
    cues: { logo: 'Conexo Duelo', known: 'já conhecem', pairs: 'em duplas', versus: 'uma contra', crowd: 'quem não está', bet: 'aposta fichas' },
  },
  {
    id: 's2',
    text: 'Para entrar, abra o site no Chromebook, digite o código de quatro letras que aparece na tevê e o seu nome. Todo mundo começa com as mesmas fichas. Quando a turma estiver na sala, o professor começa.',
    cues: { site: 'abra o site', code: 'código de quatro letras|código de 4 letras', name: 'seu nome', chips: 'mesmas fichas', room: 'turma estiver', start: 'professor começa' },
  },
  {
    id: 's3',
    text: 'A cada rodada, a roleta sorteia duas duplas: a Laranja e a Azul. Ninguém repete antes de todo mundo jogar, e as duplas sempre mudam. Se for você, a sua tela avisa: Você vai duelar!',
    cues: { spin: 'roleta sorteia', orange: 'Laranja', blue: 'Azul', fair: 'Ninguém repete', change: 'duplas sempre mudam', you: 'Se for você', duel: 'vai duelar' },
  },
  {
    id: 's4',
    text: 'Cada dupla recebe nove palavras. Escondidos ali, tem dois grupos de três que combinam. Aqui, Processador, Cooler e Placa-mãe são peças do PC. Chrome, Firefox e Safari são navegadores. E as outras três? São coringas, só para confundir!',
    cues: { nine: 'nove palavras|9 palavras', groups: 'dois grupos', g1: 'Processador', g1b: 'Cooler', g1c: 'Placa', g1name: 'peças do', g2: 'Chrome', g2b: 'Firefox', g2c: 'Safari', g2name: 'navegadores', jokers: 'outras três', confuse: 'confundir' },
  },
  {
    id: 's5',
    text: 'Cada um da dupla marca três blocos: a Ana marca um grupo, e a Bia marca o outro. O bloco que o parceiro marcou fica travado. Por isso, conversem e combinem quem pega cada grupo!',
    cues: { three: 'marca três|marca 3', ana: 'a Ana marca', bia: 'a Bia marca', lock: 'fica travado', talk: 'conversem', plan: 'combinem' },
  },
  {
    id: 's6',
    text: 'Com os seis blocos marcados, o botão Feito libera. Quando os dois apertam, a dupla terminou. Se as duas duplas apertarem Feito, a rodada acaba na hora. Se não, acaba quando o tempo zerar.',
    cues: { six: 'seis blocos|6 blocos', button: 'botão Feito', both: 'os dois apertam', pairs: 'as duas duplas', now: 'acaba na hora', time: 'tempo zerar' },
  },
  {
    id: 's7',
    text: 'E quem não foi sorteado? Vira plateia e aposta! Toque nas fichas para montar a aposta. Por exemplo, dez mais dez: vinte fichas. Depois, toque na dupla que você acha que vai ganhar. É uma aposta por rodada, e elas fecham na metade do tempo, ou quando uma dupla aperta Feito. Aí é só torcer, vendo os dois tabuleiros ao vivo!',
    cues: { who: 'quem não foi', crowd: 'Vira plateia', tap: 'Toque nas fichas', ten1: 'dez mais|10 mais', ten2: 'dez vinte|10 vinte', twenty: 'vinte fichas|20 fichas', pick: 'toque na dupla', once: 'uma aposta por', half: 'metade do tempo', feito: 'uma dupla aperta', watch: 'só torcer', live: 'ao vivo' },
  },
  {
    id: 's8',
    text: 'Acabou a rodada? Hora da revelação! Cada bloco cresce na tevê. Verde é acerto. Vermelho é erro, ou coringa. E o contorno verde era do grupo, mas ninguém marcou. No fim, aparecem os dois grupos.',
    cues: { end: 'Acabou a rodada', reveal: 'revelação', grow: 'Cada bloco cresce', green: 'Verde é', red: 'Vermelho é', joker: 'ou coringa', outline: 'contorno verde', nobody: 'ninguém marcou', groups: 'No fim' },
  },
  {
    id: 's9',
    text: 'Vence a dupla com mais blocos certos. Empatou? Ganha quem completou mais grupos. Empatou de novo? Quem apertou Feito primeiro. Aqui, a Laranja acertou seis, e a Azul, quatro. Laranja vence!',
    cues: { most: 'mais blocos certos', tie1: 'Empatou', groups: 'completou mais grupos', tie2: 'Empatou de novo', first: 'Feito primeiro', here: 'Aqui', orange: 'Laranja acertou', blue: 'e a Azul', win: 'Laranja vence' },
  },
  {
    id: 's10',
    text: 'Agora, as fichas! O Edu apostou vinte na Laranja e acertou: recebe o dobro, quarenta! O Fer apostou quarenta na Azul e errou: perdeu a aposta. E a dupla que venceu divide o que apostaram nela: cinquenta fichas, vinte e cinco para cada. Deu empate? Todo mundo recebe a aposta de volta.',
    cues: { chips: 'as fichas', edu: 'O Edu apostou', double: 'recebe o dobro', fer: 'O Fer apostou', lost: 'perdeu a aposta', pair: 'a dupla que venceu', fifty: 'cinquenta fichas|50 fichas', split: 'vinte e cinco|25', tie: 'Deu empate', back: 'de volta' },
  },
  {
    id: 's11',
    text: 'Depois de cada rodada, o placar mostra as fichas de todo mundo, subindo e descendo. E depois da última rodada, vem o pódio: vence quem juntar mais fichas!',
    cues: { board: 'o placar', move: 'subindo e descendo', last: 'última rodada', podium: 'pódio', win: 'vence quem' },
  },
  {
    id: 's12',
    text: 'Resumindo: no duelo, conversem e fujam dos coringas. Na plateia, aposte com cuidado, porque ficha perdida não volta! [excited] Preparados? Então... que comece o duelo!',
    cues: { talk: 'conversem', jokers: 'fujam dos coringas', bet: 'aposte com cuidado', lost: 'ficha perdida', ready: 'Preparados', go: 'que comece' },
  },
];
