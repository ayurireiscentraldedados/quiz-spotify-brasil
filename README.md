# Quiz Top Spotify Brasil (2017–2026)

Quiz musical com as músicas mais ouvidas no Spotify Brasil entre 2017 e 2026. A cada rodada um ano é sorteado (sem repetir), toca um trecho de 30 segundos e o jogador tenta acertar a música e o artista.

Site estático (HTML, CSS e JavaScript puro), sem build e sem dependências.

## Arquivos

| Arquivo | Função |
| --- | --- |
| `index.html` | Estrutura das telas do quiz |
| `styles.css` | Visual, responsividade (container queries) e tema escuro |
| `app.js` | Lógica do jogo, áudio, autocomplete e integração com embed |
| `songs.js` | Catálogo das 75 músicas sorteáveis + lista extra do autocomplete |
| `embed-exemplo.html` | Página de exemplo com o quiz embedado numa matéria |

As prévias de áudio e as capas vêm da API pública da Deezer (com a do iTunes como reserva), buscadas no navegador na hora do jogo.

## Como embedar

```html
<iframe
  id="spotify-quiz-embed"
  src="https://ayurireiscentraldedados.github.io/quiz-spotify-brasil/?embed=1"
  title="Quiz Top Spotify Brasil (2017 a 2026)"
  scrolling="no"
  allow="autoplay; clipboard-write"
  style="width:100%;min-height:440px;border:0;display:block;overflow:hidden;"
></iframe>
<script>
  window.addEventListener("message", function (event) {
    if (!event.data) return;
    var iframe = document.getElementById("spotify-quiz-embed");
    if (event.data.type === "QUIZ_SPOTIFY_RESIZE" && iframe) {
      iframe.style.height = event.data.height + "px";
    }
  });
</script>
```

Parâmetros de URL:

- `?embed=1` remove margens externas (ativado automaticamente dentro de iframe).
- `?theme=dark` usa a versão escura, para sites de fundo escuro.

O quiz envia eventos `QUIZ_SPOTIFY_EVENT` (`start` e `complete`) via `postMessage`, caso queira medir quantos leitores jogaram até o fim.
