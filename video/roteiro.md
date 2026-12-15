# Vídeo: como funciona o Conexo Duelo

Vídeo para a TV da sala (1920×1080, 30 fps, cerca de 3 min), feito em Remotion. É o último slide de `/slide` (e abre direto em `/video`), logo antes de a turma jogar.

**Ideia central:** é o Conexo que a turma já conhece, só que em duplas, uma contra a outra, e quem não está duelando vira plateia e aposta fichas. O vídeo explica entrar na sala, o sorteio, o tabuleiro (2 grupos de 3 + 3 coringas), cada um marcar 3, o botão FEITO, as apostas da plateia, a revelação, quem vence, o pagamento das fichas e o placar/pódio. O exemplo é o mesmo dos slides: Ana + Bia (Laranja) contra Caio + Duda (Azul); Edu, Fer, Gabi e Hugo apostam.

## Voz no ElevenLabs

- **Voz:** Amanndev (ID `VnO7flSpwktZAgGGSQ2V`), a mesma do LeilãoTEC e do Agência TI.
- **Modelo:** Eleven v4 (`eleven_v4`). Ele entende a marcação `[excited]`. Se gerar com o Eleven Multilingual v2, apague as marcações.
- **Pronúncia:** "TV" está escrito "tevê", como se fala. Na tela aparece certo.
- **Tamanho:** cerca de 2.500 caracteres no total, em 12 falas (1 crédito por caractere).

## Onde salvar cada áudio

Salve em **`video/public/voice/`**, com exatamente o nome da tabela, em `.mp3`.

| Arquivo | Cena | Texto da narração |
|---|---|---|
| `s1.mp3` | Abertura | [excited] Fala, turma! Bem-vindos ao Conexo Duelo! É o Conexo que vocês já conhecem, só que em duplas, uma contra a outra. E quem não está duelando também joga: vira plateia e aposta fichas na dupla favorita! |
| `s2.mp3` | Entrar na sala | Para entrar, abra o site no Chromebook, digite o código de quatro letras que aparece na tevê e o seu nome. Todo mundo começa com as mesmas fichas. Quando a turma estiver na sala, o professor começa. |
| `s3.mp3` | Sorteio | A cada rodada, a roleta sorteia duas duplas: a Laranja e a Azul. Ninguém repete antes de todo mundo jogar, e as duplas sempre mudam. Se for você, a sua tela avisa: Você vai duelar! |
| `s4.mp3` | Tabuleiro | Cada dupla recebe nove palavras. Escondidos ali, tem dois grupos de três que combinam. Aqui, Processador, Cooler e Placa-mãe são peças do PC. Chrome, Firefox e Safari são navegadores. E as outras três? São coringas, só para confundir! |
| `s5.mp3` | Cada um marca 3 | Cada um da dupla marca três blocos: a Ana marca um grupo, e a Bia marca o outro. O bloco que o parceiro marcou fica travado. Por isso, conversem e combinem quem pega cada grupo! |
| `s6.mp3` | FEITO | Com os seis blocos marcados, o botão Feito libera. Quando os dois apertam, a dupla terminou. Se as duas duplas apertarem Feito, a rodada acaba na hora. Se não, acaba quando o tempo zerar. |
| `s7.mp3` | Plateia aposta | E quem não foi sorteado? Vira plateia e aposta! Toque nas fichas para montar a aposta. Por exemplo, dez mais dez: vinte fichas. Depois, toque na dupla que você acha que vai ganhar. É uma aposta por rodada, e elas fecham na metade do tempo, ou quando uma dupla aperta Feito. Aí é só torcer, vendo os dois tabuleiros ao vivo! |
| `s8.mp3` | Revelação | Acabou a rodada? Hora da revelação! Cada bloco cresce na tevê. Verde é acerto. Vermelho é erro, ou coringa. E o contorno verde era do grupo, mas ninguém marcou. No fim, aparecem os dois grupos. |
| `s9.mp3` | Quem vence | Vence a dupla com mais blocos certos. Empatou? Ganha quem completou mais grupos. Empatou de novo? Quem apertou Feito primeiro. Aqui, a Laranja acertou seis, e a Azul, quatro. Laranja vence! |
| `s10.mp3` | Fichas | Agora, as fichas! O Edu apostou vinte na Laranja e acertou: recebe o dobro, quarenta! O Fer apostou quarenta na Azul e errou: perdeu a aposta. E a dupla que venceu divide o que apostaram nela: cinquenta fichas, vinte e cinco para cada. Deu empate? Todo mundo recebe a aposta de volta. |
| `s11.mp3` | Placar e pódio | Depois de cada rodada, o placar mostra as fichas de todo mundo, subindo e descendo. E depois da última rodada, vem o pódio: vence quem juntar mais fichas! |
| `s12.mp3` | Encerramento | Resumindo: no duelo, conversem e fujam dos coringas. Na plateia, aposte com cuidado, porque ficha perdida não volta! [excited] Preparados? Então... que comece o duelo! |

O texto de cada fala e as marcas de sincronia ficam em `src/script.ts`. Se mudar uma fala, mude lá também.

## Depois de salvar os áudios

Dentro da pasta `video/`:

```bash
npm run voice
```

```bash
npm run render
```

```bash
npm run poster
```

O `npm run voice` mede cada áudio e ajusta o tempo das cenas sozinho. As animações caem na palavra exata usando o tempo de cada palavra: o alinhamento que o ElevenLabs devolve junto com o áudio fica em `voice-words/sN.json` (`[["palavra", segundo], ...]`). Sem esse arquivo, com `ELEVENLABS_API_KEY` no `.env.local` da raiz, ele transcreve o áudio. Sem nenhum dos dois, distribui as marcas pelo tamanho do texto. Se regravar uma fala, apague o `voice-words/` dela (ou troque pelo alinhamento novo).

O vídeo sai em `public/video/conexo-duelo.mp4` e o pôster em `public/video/poster.jpg` (o `npm run build` da raiz não apaga essa pasta). Depois é só fazer commit: o Render serve a pasta `public/`.

Sem áudio, o vídeo ainda funciona: cada cena dura o tempo estimado da fala.

Para conferir o visual sem renderizar tudo: `node scripts/stills.mts 300 900 1500` salva prints desses quadros em `out/`. O `npm run timeline` mostra em que quadro começa cada cena.

## Sons e visual

- Clique do mouse, whoosh, ding e switch: biblioteca de sons do Remotion (remotion.media), os mesmos do LeilãoTEC e do Agência TI. Ficam em `video/public/sfx/`.
- Sons do jogo (clique, roleta, acerto, erro, ficha, vitória...): o jogo sintetiza na hora (`src/shared/fx.js`). O `npm run sounds` gera os mesmos sons, com as mesmas notas e envelopes, em `video/public/sounds/`.
- Fontes (Bungee e Rubik), cores, teclas, fichas e avatares: os mesmos do jogo, redesenhados quadro a quadro em `src/kit.tsx`. Animações só por quadro (`useCurrentFrame`), nunca por CSS animation.
