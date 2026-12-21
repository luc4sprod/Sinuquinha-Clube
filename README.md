<p align="center">
  <img src="assets/logo.svg" alt="Sinuquinha Clube" width="560">
</p>

<p align="center">
  <b>Sinuca bola 8 no navegador, para jogar com os amigos.</b><br>
  Grátis, de código aberto, sem anúncios e sem cadastro.
</p>

<p align="center">
  <a href="https://luc4sprod.github.io/Sinuquinha-Clube"><b>▶ Jogar agora</b></a>
</p>

---

## O que é

O **Sinuquinha Clube** é um jogo de sinuca inspirado em *8 Ball Pool* e *Hustle Kings*, feito para rodar direto no navegador, no celular ou no computador. Não há nada para instalar: abra o link, escolha um nome e jogue.

- **Gratuito e livre de anúncios.** Sem loja, sem moedas, sem propagandas.
- **Sem cadastro.** Você só digita um apelido.
- **Partidas privadas.** Crie uma sala, mande o convite e jogue só com quem você chamou.
- **Visão 2D ou 3D**, com a câmera acompanhando a direção da tacada.
- **Modo solo**, para treinar limpando a mesa sozinho.

## Como jogar

**Objetivo (bola 8).** Quem encaçapar primeiro uma bola depois da saída fica com o grupo dela, **lisas (1 a 7)** ou **listradas (9 a 15)**. Encaçape todas as bolas do seu grupo e, por último, a **bola 8**.

**Controles**

| Ação | Como fazer |
|---|---|
| Mirar | Arraste na mesa para girar o taco. Os botões **◀ ▶** fazem o ajuste fino. |
| Dar a tacada | Puxe a barra de **força**, ao lado da mesa, e solte. A seta à frente da bola branca mostra a intensidade. |
| Efeito vertical | Arraste o ponto vermelho na bola ao lado dos botões: para cima é **seguida**, para baixo é **puxada**. |
| Visão 3D | Botão **3D**. Arraste para os lados para girar a mira e a câmera, e para cima ou para baixo para inclinar. |
| Som | Botão 🔊 / 🔇 |

**Faltas.** Há falta se a bola branca cair na caçapa, se ela não tocar em nenhuma bola ou se a primeira bola tocada não for do seu grupo. O adversário joga com **bola na mão**: arraste a branca para onde quiser. Encaçapar a 8 antes da hora é derrota.

**Modos de jogo**

- **JOGAR**: escolha **2 jogadores** no mesmo aparelho ou **1 jogador**, para encaçapar todas as bolas sozinho. O recorde de tacadas e tempo fica salvo no aparelho.
- **Criar sala**: gera um código e um link de convite. Quem criou precisa deixar o jogo aberto na tela.
- **Entrar**: digite o código recebido, ou abra o link do convite.
- **Placar geral**: vitórias e derrotas entre os jogadores. Ele é sincronizado quando os dois se conectam.

> As regras são simplificadas: não há caçapa cantada nem exigência de tabela depois do contato.

## Privacidade e transparência

- Não existe conta, anúncio, rastreador ou serviço de estatísticas.
- Nome, placar, recorde e preferências ficam **apenas no seu navegador** (`localStorage`). Limpar os dados do navegador apaga tudo.
- O jogo online é de **aparelho para aparelho** (WebRTC). Nenhuma partida passa por um servidor do projeto nem fica gravada.
- Para os dois aparelhos se encontrarem, o jogo usa o servidor público do [PeerJS](https://peerjs.com) e servidores STUN e TURN (o do Google e os do PeerJS). Como em qualquer conexão direta, o adversário pode ver o seu endereço de IP.
- As fontes (Poppins e Montserrat) são carregadas do Google Fonts.

## Para quem quer mexer no código

```
index.html        telas de menu e de jogo
css/style.css     visual
js/game.js        física, regras, salas e placar
js/view3d.js      visão 3D (Three.js)
js/audio.js       sons (sintetizados, ou arquivos em assets/sons/)
assets/           logo e sons
```

Rodar no seu computador:

```
python -m http.server
```

e abrir `http://localhost:8000`. Para publicar a sua cópia, ative o GitHub Pages em **Settings → Pages**, com a branch `main`.

Quer usar gravações reais de sons? Coloque os arquivos em `assets/sons/` e preencha os caminhos em `js/audio.js`. Se a conexão entre aparelhos falhar em redes mais restritivas, configure um servidor TURN em `TURN`, no `js/game.js`.

Sugestões e correções são bem-vindas: abra uma *issue* ou um *pull request*.

## Créditos

Feito com [Three.js](https://threejs.org) e [PeerJS](https://peerjs.com). Projeto de [luc4sprod](https://github.com/luc4sprod).
