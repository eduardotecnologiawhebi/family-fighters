# Family Fighters — versão 3.5

Jogo original de luta da família, em português, para navegador. Funciona inteiramente no cliente, sem backend, contas, dependências externas ou banco de dados.

## Jogar
- Extraia o ZIP para uma pasta.
- Abra `index.html` em um navegador moderno, mantendo a pasta `assets` e os arquivos JavaScript/CSS ao lado.
- Escolha seu lutador, escolha o adversário e clique em **Lutar**.
- No celular, use os botões de toque; para melhor experiência, vire o aparelho para a horizontal.
- O áudio começa após a interação do jogador e pode ser desativado no topo. A trilha original de rock toca durante as lutas; a Batchan recebe uma marcha orquestral exclusiva na apresentação e no Mutirão da Batchan. As músicas pausam com a partida e não sobrepõem a fala do Ryan.

## Publicar no GitHub Pages
1. Crie um repositório, por exemplo, `family-fighters`.
2. Envie **o conteúdo extraído**, incluindo `index.html`, `styles.css`, `roster.js`, `game.js` e toda a pasta `assets/`, para a raiz da branch principal.
3. Nas configurações do repositório, abra **Pages**, escolha a publicação a partir da branch principal (normalmente `main`) e da pasta raiz.
4. Assim que a publicação estiver pronta, abra o endereço que o próprio GitHub Pages informar.

Atenção: um endereço público do GitHub Pages pode ser acessado por outras pessoas. Confirme que os participantes e responsáveis por menores estão de acordo antes de tornar as artes públicas. O pacote não inclui as fotografias originais, somente artes geradas a partir delas.

## Controles
Os controles simples são o padrão. Em **2 jogadores**, as duas pessoas jogam no mesmo aparelho; no computador, usem respectivamente as teclas abaixo, e no celular, os dois painéis de toque. O botão Atacar aproxima e golpeia automaticamente; pode ser mantido pressionado. O modo fácil tem CPU mais lenta e menos agressiva.

| Ação (simples) | Jogador 1 | Jogador 2 |
| --- | --- | --- |
| Atacar | Espaço | Enter |
| Defender (segure) | S | ↓ |
| Poder | L | M |
| Ajuda surpresa | I | H |

Os controles clássicos continuam disponíveis:

| Ação | Jogador 1 | Jogador 2 |
| --- | --- | --- |
| Andar | A / D | ← / → |
| Pular | W | ↑ |
| Defender | S | ↓ |
| Soco | J | B |
| Chute | K | N |
| Especial (65 pontos de energia) | L | M |
| Ajuda surpresa (uma vez por round) | I | H |

ESC pausa ou retoma. São partidas de até 60 segundos por round, com vitória de dois rounds e limite de cinco em caso de empates. Há três dificuldades da CPU. Ao terminar a partida com vencedor, a cena automática **Final de Novela** encena uma derrota teatral com brilho, confete e falas engraçadas, sem ferimentos gráficos.

## Elenco e poderes
1. Claudio — Transformação Capilar (cabeleira, força e velocidade aumentadas temporariamente). Quando vence Ryan, uma cena exclusiva mostra Ryan chamando “Mamãe!”, Lucila entrando e dando um soco cômico em Claudio; o resultado da luta não muda. A fala usa a voz genérica do dispositivo, se disponível, e sempre aparece na tela.
2. Bia — Chutes Supersônicos.
3. Isabella — Pane no Sistema.
4. Márcio — Tornado de Chinelos.
5. Hanako — Chinelada Interdimensional.
6. Thata — Explosão de Bolo.
7. Miharu — Furacão de Flores.
8. Ryan — Multiplicação Ninja.
9. Lu — Tsunami Azul.
10. Lucila — Tornado do Vestido.
11. Marquinho — Superlatido Sônico (o cachorro aparece ao lado, sem receber ataques).
12. Batchan — Poder Ancestral. Ao vencer, chama os demais lutadores disponíveis todos ao mesmo tempo, em uma multidão, para a finalização cômica Mutirão da Batchan, sem o ajudante surpresa.
13. Piti — Tatuagens Vivas.
14. Neusa — Risada Supersônica.
15. Xande — Combo do Sorriso.
16. Yo — Escudo do Mestre.
17. Gordinho — Onda da Gambiarra.
18. **Ajudante surpresa.** Personagem especial de homenagem e apoio, revelado somente quando alguém aciona Ajuda. Não ataca, não recebe dano nem é derrotado. Protege e recupera vida uma vez por rodada.

19. Cai — Esferas Explosivas.
20. Matheus — Ataque Wi-Fi. Ao vencer a partida, aparece sua foto com a comemoração exclusiva **CHAMA!**.
21. Marcelo — Superanzol.
22. Luana — Olhar Hipnótico.

## Personalizar
Edite `roster.js` para ajustes definitivos no título de lutador, nome, poder, atributos e sprite. O botão **Editar nomes** na tela inicial oferece personalização local no navegador; use **Exportar nomes** para guardar uma lista JSON. Os nomes já fornecidos foram incluídos como nomes padrão do projeto.

## Arte e áudio
- Artes de postura, soco e chute individuais organizadas em atlas WebP com transparência; recortes por coordenadas no Canvas.
- Retrato exclusivo do ajudante surpresa, transformação capilar de Claudio, mascote e arena do churrasco, com variação noturna.
- Trilha instrumental original e efeitos sonoros interativos.
- As poses são imagens estáticas alternadas com interpolação, deslocamentos, efeitos e colisões; não são animações 3D completas quadro a quadro.

## Estado da versão
Protótipo jogável. A lógica (dano, rounds, poderes de todos os combatentes, cura e proteção do Guardião) e a renderização do Canvas foram verificadas em teste automatizado. O navegador gráfico não estava disponível no ambiente de desenvolvimento para validar a interface e os gestos em dispositivos físicos. Teste no computador e no celular após publicar para ajustes de balanceamento, controles e fidelidade visual.
