# Conexo Duelo

Duelo de duplas em tabuleiros 3x3 para a sala de aula: a TV mostra os dois tabuleiros ao vivo, quem não está duelando aposta fichas 3D na dupla favorita.

- **TV / professor:** `/professor`
- **Alunos (Chromebook):** `/` ou direto `/CÓDIGO`
- **Como jogar (slides):** `/slide`. O último slide é o vídeo explicativo, que também abre direto em `/video`.

## Regras

- A cada rodada o sorteio escolhe 2 duplas. Ninguém repete jogo antes de todos jogarem, e duplas não se repetem.
- Cada dupla recebe um tabuleiro diferente: 2 grupos de 3 palavras + 3 coringas.
- Cada integrante marca exatamente 3 blocos, e o que um marcou o parceiro não pode marcar.
- **FEITO** libera com os 6 blocos marcados. Se as duas duplas apertarem, a rodada acaba antes do tempo.
- Apostas fecham na metade do tempo, ou quando uma dupla aperta FEITO.
- Pagamento:
  - Quem apostou na dupla vencedora recebe o dobro do que apostou.
  - Quem apostou na dupla perdedora perde a aposta.
  - A dupla vencedora divide entre si o total apostado nela.
  - Em caso de empate, as apostas são devolvidas.
- No fim das rodadas, vence quem tiver mais fichas (pódio top 5).

## Desenvolvimento

```bash
npm install
npm run build      # gera public/ (minificado + brotli/gzip), commitado no repositório
npm start          # http://localhost:3000
npm run sim ABCD 8 # 8 robôs entram na sala ABCD para testar
node scripts/test-logic.mjs
```

O build é feito localmente: o Render só roda `npm ci --omit=dev` (instala apenas o socket.io) e `node server/index.js`. As salas ficam em memória.

## Vídeo de como jogar

Projeto Remotion separado em `video/` (com o próprio `package.json`), narração do ElevenLabs (voz Amanndev, Eleven v4). O roteiro e as instruções de voz estão em `video/roteiro.md`. Para atualizar, dentro de `video/`: `npm run voice`, `npm run render` e `npm run poster`. A saída vai para `public/video/`, que o build da raiz não apaga.
