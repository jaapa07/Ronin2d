# Ronin do Véu — Crônicas 2D (v10)

Versão **totalmente 2D** (canvas 2D, pixel-art) feita com o *Game Pixel-Art Concept Pack*.
Roda no PC e no celular. A versão 3D (v1, three.js) fica no repositório `jaapa07/fight_duel`.

## Edição v10 · O Rosto do Véu

**Reações entre heróis.** Um golpe com seta marca o inimigo com o elemento do herói. Troque com Q perto dele e o próximo herói dispara uma reação. São 7 famílias (fogo, gelo, sombra, vento, raio, luz e terra) e 21 reações, cada uma com efeito próprio. A lista da sua equipe fica em **Pausa → Golpes**, e a tela Equipe mostra os pares.

| Exemplo | Reação | Efeito |
|---|---|---|
| Fogo + Gelo | Choque Térmico | Explosão de vapor que lança quem está perto |
| Gelo + Sombra | Geada Negra | Congela e deixa o alvo frágil, com +30% de dano por 5 s |
| Raio + Vento | Tempestade | Cinco raios caem sobre os inimigos próximos |
| Luz + Terra | Flor de Cristal | Um cristal brota e solta moedas, SP e fragmentos |

**Estilo.** O medidor vai de D a SS. Variar os golpes sobe a nota e rende mais SP. Repetir o mesmo golpe ou levar dano derruba.

**Truques dos monstros.** 36 monstros ganharam uma jogada própria, com aviso e uma forma de escapar.

**Capítulo 3.** Três fases com cenário, clima, objetivo e música próprios, 11 monstros e um epílogo.

| Fase | O que muda | Chefe |
|---|---|---|
| 8 · Passo da Neve | A ventania empurra todo mundo. Defenda para fincar os pés | O Seu Reflexo |
| 9 · Forja do Vulcão | Bolhas no chão avisam o jorro de lava, que fere os dois lados | Tetsudaruma |
| 10 · Palácio do Véu | Bata nos espelhos: o feixe de luz atravessa a arena | Omote, chefe final |

**Torre do Véu** (na ponta do mapa, sempre aberta). São 25 andares em cinco alas, com chefe a cada cinco. Cada andar termina em duas ou três portas: combate, guardião, tesouro, mercador, fogueira ou encontro. Há 17 relíquias, 6 maldições e 8 encontros com escolhas. A subida fica guardada e continua do mesmo ponto. No topo espera Kanehime, a Voz do Sino.

| Chefe novo | Golpe | Como escapar |
|---|---|---|
| O Seu Reflexo | Mil Reflexos | Só um deles pisca. Acerte esse |
| Tetsudaruma | Sete Quedas, Oito Levantadas | Fique longe nos sete tombos e chegue perto no oitavo |
| Omote | Olhar do Véu | Vire de costas antes que os olhos abram |
| Omote, 2ª forma | Pular Corda | Pule toda vez que o fio tocar o chão |
| Omote, 3ª forma | Mil Rostos | Ache o rosto que chora |
| Kanehime | As Doze Badaladas | Fuja de onze. Na última, fique embaixo do sino |

**Sala de Treino** (no Dojo). São 112 provas: 10 fundamentos e 6 combos para cada herói. A demonstração aperta os botões na sua frente, e o painel diz por que o combo caiu. As faixas vão da branca à preta. X, E e C apertados no meio de um golpe agora emendam no combo.

**Apresentação.** Os chefes têm entrada com nome pintado a pincel e queda em câmera lenta. Qualquer botão pula. O placar mostra a nota carimbada, o XP da equipe e três marcas por fase: ninguém caiu, estilo A ou mais e dentro do tempo. São 30 marcas no total. Portas de papel fecham e abrem entre as telas.

**Trajes.** Oito trajes servem em qualquer herói: um por ala da Torre, dois da Sala de Treino e um pelas 30 marcas. A tela Heróis diz como ganhar cada um.

**Arena.** As ondas agora misturam 40 monstros, 8 guardiões e 14 chefes.

**Trilha nova.** Nove faixas inéditas, com kokyū, trompa de concha, coro, shō e sino de templo. A música tem três camadas. A última entra com estilo A ou mais, ou quando o chefe perde metade da vida.

**No celular.** Em **Configurações** você instala o jogo na tela inicial, liga a tela cheia e ajusta os botões de toque: tamanho, destaque, modo canhoto, direcional solto e posição de cada botão. Depois da primeira visita o site abre sem internet. Com internet, vale sempre a versão mais nova. A tela não apaga durante a luta.

**Fluidez.** Os sprites de golpe e as notas da música nascem num trabalhador separado (`src/obreiro.js`), fora do quadro do jogo; se o navegador não permitir, tudo é feito no próprio jogo, como antes. O resto dos desenhos fica pronto nos menus e atrás das portas de papel, e na luta só usa o tempo que sobra. O passo acompanha o ritmo da tela em 60 e 120 Hz, e um trecho pesado não faz mais o jogo correr depois.

## Edição v9 · Monstros, chefes, objetivos e história

**Monstros inteiros e animados.** O recorte antigo deixava as criaturas meio transparentes, algumas viradas para o lado errado, e o ogro sem o martelo. `tools/restaurar.py` recorta tudo de novo das pranchas originais. `src/monstros.js` anima cada criatura em cinco estados (parado, andando, preparando, atacando e ferido), conforme o corpo: bípede, pesado, quadrúpede, alado, gosma, serpente, chama. O kamikaze voador agora é uma lanterna assombrada com desenho próprio.

**Golpe-assinatura dos chefes.** Cada chefe tem um golpe só dele, com nome, dica e aviso na tela. Sai a cada quatro ataques e sempre que o chefe muda de fase.

| Chefe | Golpe | Como escapar |
|---|---|---|
| Kagero | Corte do Sol Poente | Pule quando a linha acender |
| Umbra | Noite Faminta | Não pare de andar |
| Gorramu | Martelo-meteoro | Saia da sombra e pule a onda |
| Colosso | Avalanche | Fique no espaço sem marca |
| Lich | Coroa de Crânios | Esquive assim que fecharem |
| Kurogane | Mil Lâminas | Troque de vão a cada salva |
| Asmor | Rastro Infernal | Corra para um vão do fogo |
| Dragão Lunar | Eclipse Lunar | Entre na sombra da lua |
| Wyvern Escarlate | Rasante Escarlate | Saia do trajeto pontilhado |
| Mizuchi | Maré de Mizuchi | Saia das bolhas e pule a onda |

**Objetivos de área.** Uma área de cada fase muda o ritmo: quebrar três selos, resistir 20 segundos ou proteger uma lanterna. Cumprir dá ouro e vida para a equipe. Se a lanterna apagar, a fase continua, sem o prêmio.

**História.** As sete fases têm conversas curtas na abertura, antes do chefe e no fim (`src/historia.js`). Cada uma aparece uma vez e dá para pular com Esc ou no botão Pular. No mapa, **Rever história** repete.

**Controle, vibração e progresso.** O jogo aceita controle de videogame, e as dicas trocam as teclas pelos botões. O celular e o controle vibram nos golpes fortes. Em **Configurações → Levar progresso** você copia um código e cola em outro aparelho.

**Telas.** A Vila em pé ficou ampliada, com placas para os destinos fora da vista. Os retratos mostram o rosto certo dos 17 heróis, e os avisos não cobrem mais os títulos.

## Edição v8 · Golpes, bênçãos e elites

**Golpes por seta.** As setas mudam o golpe, solto ou no meio do combo. Depois de um golpe por seta, o próximo Z já é o arremate. A lista completa do herói fica em **Pausa → Golpes**. Lá também dá para ligar ou desligar as setas que aparecem em volta do herói durante o combo.

| Comando | Golpe |
|---|---|
| Z Z Z Z | Corte, retorno, estocada e o **arremate exclusivo** do herói |
| ↑ Z | Lançador. Pule logo depois para seguir o inimigo |
| → (toque) Z | Avanço |
| ← Z no combo | Recuo cortante, com um instante de invencibilidade |
| ↓ Z | Rasteira |
| → → Z | Investida |
| Z Z Z no ar | Combo aéreo. O terceiro golpe crava o inimigo no chão e atinge quem está perto |
| ↑ Z / → Z / ↓ Z no ar | Lua crescente / Corte rasante / Mergulho |
| ↑ X | Pilar do elemento (25 SP) |
| X no ar | Rajada aérea (25 SP). Hana e Goro mantêm a cura e a fúria |

A esquiva cancela a recuperação assim que o golpe passa.

**Arremates.** Ren: Trilha de Brasas. Yuki: Pico de Gelo. Kuro: Bote da Víbora. Akira: Cruz Carmesim. Hotaru: Estilhaços de Neve. Nami: Maré Negra. Hayate: Roda do Vendaval. Raiden: Corrente de Raios. Hana: Flor da Aurora. Tsubaki: Almas Gêmeas. Shiro: Três Chamas. Sakura: Ciranda de Pétalas. Daichi: Fenda da Montanha. Rin: Cruz de Sangue. Jun: Dragão Ascendente. Touya: Trio Explosivo. Goro: Abalo Oni.

**Sprites de golpe.** `src/golpes.js` desenha em pixel art sete formas (arco, retorno, estocada, subida, giro, queda e impacto), com 8 quadros cada. A cor e a textura mudam com o elemento: chama, caco, raio, faixa, fumaça ou brilho. `tools/exportar.py` grava as folhas em `sprites/golpes/`.

**Bênçãos.** Ao limpar uma área da fase, ou a cada três ondas da Arena, a luta para e você escolhe uma entre três bênçãos. São 12, com até três níveis, e valem só até o fim da partida.

**Elites.** Na última onda de cada área um inimigo comum pode ganhar um poder: Veloz, Colosso, Blindado (golpe carregado e máximo quebram o escudo mais rápido) ou Explosivo (saia de perto quando ele cair). Elites valem 50 XP e largam mais moedas e um item.

**Inimigos.** Eles se revezam: um ataca por vez no Fácil, dois no Normal e três no Difícil. O contorno pisca em vermelho antes do ataque.

**Cenário e tela.** Barris de pólvora explodem ao apanhar e ferem os dois lados. Avisos de missão e de nível ficam no topo, sem cobrir a luta. As barras mostram o dano recente, as bordas ficam vermelhas com vida baixa, e a primeira partida ensina os comandos um por vez.

## Edição v7 · Menu de acesso rápido

**Menus no mesmo estilo.** Equipe, Evolução, Talentos, Equipamento, Missões, Conquistas, Dojo, Desafios, Mapa, Pausa, Resultado e Derrota usam agora os mesmos cartões, botões e cabeçalho do menu inicial. Todos têm o botão **‹ Menu** no canto superior esquerdo. O fundo cobre a tela inteira em qualquer formato.

**Celular em pé.** Os menus não ficam mais numa faixa pequena no meio da tela. Cada um é dividido em blocos ampliados que ocupam a altura do aparelho. As listas de Missões, Conquistas, Desafios e Dojo usam linhas de duas camadas, e os Desafios mostram mais itens por vez. A pausa e a derrota abrem um painel grande. Para testes, `V2.toCanvas(x, y)` converte uma posição da tela 640×360 para o canvas, já considerando esses blocos.

**Jogar** inicia a fase mais avançada que você liberou. **Mapa** permite escolher outra fase. Abra **Equipe**, **Evolução**, **Talentos** ou **Equipamentos** para preparar o grupo. O número em Talentos mostra os pontos disponíveis do primeiro herói. A barra de missões diárias avisa quando há recompensas para receber.

Use toque, mouse ou setas e Enter. O ícone de ajustes abre dificuldade, som e efeitos. Esc abre ou fecha os ajustes no início e pausa durante a luta. Na pausa, selecione a última opção para voltar ao menu. O progresso continua usando a chave da v6 no armazenamento do navegador.

Para verificar o menu offline, rode `python tests/menu.py` com Playwright e Chromium. Para testar a movimentação por toque, inicie `python -m http.server 8765` na pasta do projeto e execute `node tests/mobile.js` com Playwright para Node em outro terminal. A variável CHROME permite selecionar o executável. Os testes usam perfis temporários.

## Edição v6 · Jornada pelas vilas

Abra **Ronin-do-Veu.html** ou rode o projeto pelo index.html em um servidor local. O HTML independente funciona sem internet e inclui os sons. O jogo utiliza o mesmo identificador de progresso da v5. Se você já jogava em um site, mantenha a mesma origem e o mesmo perfil do navegador. Uma cópia local em um caminho diferente pode iniciar uma partida separada.

### Primeiros passos

1. Abra **Vilas** e caminhe até o Mestre Itsu. Use A/D, as setas ou um toque no destino. Enter, Z ou espaço interagem com o ponto mais próximo.
2. Use o ponto inicial de talento. No mercado, selecione Brasa e confirme para equipar a braçadeira gratuita.
3. Vá até o portal Campanha ou volte ao menu e abra o Mapa. Cada fase continua disponível pelas regras originais de desbloqueio.
4. Volte à vila para receber as recompensas no mural. Siga à direita para explorar a trilha e o Porto da Lua. Os sinos abrem duas passagens secretas.

### Talentos e equipamentos

Use as setas para escolher, Enter para confirmar, Q para trocar de herói liberado, X e C para alternar abas e Esc para sair. Por toque, use as abas superiores, as setas junto ao personagem e o botão de confirmação. As duas lojas acessam o mesmo acervo.

Cada herói tem cinco pontos possíveis, nos níveis 1, 3, 6, 10 e 15. As três colunas representam ataque, sobrevivência e energia. Aprenda cada coluna de cima para baixo. Para devolver pontos, retire os talentos de baixo para cima. A troca é gratuita. As três árvores usam as mesmas regras para todos os heróis, com escolhas salvas individualmente.

Os 12 equipamentos têm quatro raridades. Braçadeiras aumentam o dano, mantos aumentam a vida e talismãs reduzem a recarga de E. A compra equipa a peça. Confirme de novo para removê-la. A coleção pode ser usada por vários heróis ao mesmo tempo. As cores e os detalhes são aplicados durante o jogo. A galeria de PNGs mostra as formas básicas sem os acessórios da coleção. A primeira vitória sobre cada tipo de chefe concede uma peça disponível enquanto houver peças elegíveis.

### Missões e conquistas

Três missões são selecionadas entre nove objetivos a cada dia, conforme a data local do dispositivo. Receba o ouro antes da virada do dia. As seis conquistas da vila são permanentes e complementam os desafios do menu principal. As recompensas não se repetem no mesmo ciclo.

### Chefes e ambientes

Os dez chefes passam para a segunda forma com 58% de vida e para a terceira com 24%. A mudança tem uma animação de preparação. Na última forma, saia das colunas demarcadas antes de a barra junto ao chão se completar. A quantidade de zonas de impacto varia conforme o chefe. As novas formas combinam o sprite de origem com camadas animadas de energia.

As sete fases receberam iluminação, paisagem em camadas e efeitos ambientais. O modo Efeitos reduzidos no menu de pausa diminui a animação ambiente, os flashes e o tremor. A exploração é lateral, com duas vilas, uma trilha e dois locais escondidos. As batalhas acontecem na campanha e na Arena.

### Testes adicionais

Com Python, Playwright e Chromium disponíveis, rode `python tests/jornada.py`, `python tests/evolucao.py` e `python tests/evolucao_mobile.py` após gerar o HTML offline. Os testes usam um perfil temporário.


### Evolução individual

Abra Evolução no menu inicial para ver os bônus, as metas de XP e a prévia da forma final. Use as setas laterais e Enter ou toque na tela. A prévia é visual. Os valores exibidos correspondem ao progresso salvo.

Cada herói vai do nível 1 ao 20 na campanha e na Arena. A dificuldade por onda e os bônus do Dojo continuam separados. O navegador grava o XP após as derrotas dos inimigos. Perfis anteriores à v5 começam no nível 1. O jogo lê os dados anteriores se estiver na mesma origem e perfil. Abrir o HTML com outro nome ou caminho pode criar outro armazenamento local. Não há sincronização entre dispositivos.

O último herói a causar dano recebe 20 XP por inimigo comum, 50 por elite e 100 por chefe. Outros aliados vivos ganham metade. O primeiro avanço custa 40 XP, e cada novo avanço custa 10 a mais. O máximo exige 2.470 XP acumulados. Cada avanço acrescenta 2% da vida base e 2% de dano base. A vida máxima é arredondada.

| Nível | Bônus |
|---|---|
| 2 | Fôlego recupera 4 SP por inimigo derrotado pelo herói. |
| 3 | A tecla E ou o botão E ativa uma técnica exclusiva sem gastar SP. Recarga de 9 segundos de combate. |
| 5 | Aparar ou executar uma esquiva perfeita cura 6 de vida. |
| 10 | A guarda ancestral anula o primeiro golpe recebido em cada partida. |
| 15 | Os golpes máximos causam 25% mais dano. |
| 20 | A recarga da técnica diminui para 5 segundos. |

### Arte e animação

Para jogar, abra **Ronin-do-Veu.html**. Para ver o elenco sem desbloquear personagens e examinar cada movimento, abra **sprites/Galeria.html** depois de extrair o ZIP. A galeria não altera o progresso.

O arquivo src/poses.js desenha o corpo por partes, usa os rostos dos atlas originais e mantém as poses recentes em memória. As 68 folhas PNG em sprites são exportações para reutilização. A forma inicial está na raiz de sprites. As demais ficam em nv3, nv10 e nv20. A galeria permite escolher a forma de cada herói. Cada linha representa uma sequência de 8 posições. A ordem está em sprites/layout.json. Cada célula tem 176 × 144 px e a origem dos pés é (72, 110). As poses são compartilhadas com variações de traje, cor e equipamento. O jogo sincroniza os quadros com os momentos de impacto e acrescenta os efeitos em tempo real. As células podem repetir poses de sustentação.

O gerenciador de ações agora conserva eventos criados durante outra ação. Isso permite completar as investidas encadeadas. Os valores de dano e as caixas de colisão foram mantidos.

Após atualizar o HTML offline, rode `python tools/exportar.py` para gerar os PNGs e o arquivo de coordenadas. Requer Playwright para Python e Chromium. A variável CHROME pode indicar o executável local.

## Controles e recursos da v3

Abra **Ronin-do-Veu.html** com dois cliques para jogar offline. As imagens, os 47 efeitos e a trilha sonora estão incorporados. O navegador pode separar o progresso por endereço ou arquivo. Para continuar um jogo salvo no site, use o mesmo navegador e endereço de antes.

O menu exibe a equipe ativa. As marcas abaixo do ouro indicam o avanço pelas áreas da fase. A barra de SP tem divisões de 25 pontos. A pausa (P ou Esc) permite reduzir os flashes, desligar o tremor de câmera e controlar o som. Use as setas e Enter ou toque na opção. A partida pausa ao perder o foco.

A v3 guarda comandos durante o impacto e aceita golpes um pouco antes da janela de combo. O estado dos chefes fica restrito à tentativa atual.

## Desenvolvimento

Depois de alterar os fontes, rode `python tools/offline.py` para reconstruir o HTML independente com Python 3.

## Como abrir o código em desenvolvimento
- **GitHub Pages**: ative em Settings → Pages (branch `main`, pasta `/`) e o jogo fica em
  `https://jaapa07.github.io/Ronin2d/`.
- **No PC**: `git clone https://github.com/jaapa07/Ronin2d` e rode `python3 -m http.server` na pasta, depois abra
  `http://localhost:8000`. Abrir o `index.html` com dois cliques não funciona (o navegador bloqueia as imagens).

## Como jogar
| Ação | Teclado | Toque |
|---|---|---|
| Mover | ← → (ou A/D) | joystick esquerdo |
| Pulo / pulo duplo | Espaço | ▲ |
| Combo de 4 golpes | Z | Z |
| Golpes por seta | ↑ ↓ → ← + Z, no chão e no ar | joystick + Z |
| Especial (25 SP) | X | X |
| Meditar (cura, 40 SP) | ↓+X | joystick ↓ + X |
| Técnica individual (nível 3) | E | E |
| Golpe máximo (100 SP) | C | C |
| Esquiva (invencível) | Shift | » |
| Esquiva perfeita (câmera lenta + contra-ataque) | Shift no último instante | » |
| Defesa / **aparar** (devolve projéteis) | segurar ↓ (no tempo certo = aparar) | joystick ↓ |
| Golpe carregado (2 níveis) | segurar Z e soltar | segurar Z |
| Correr / investida | ← ← ou → → (e Z correndo) | joystick até o fim |
| Mergulho com onda de choque | ↓+Z no ar | joystick ↓ + Z no ar |
| Assistência do parceiro | Q no meio de um golpe | ⇄ no meio de um golpe |
| Trocar herói (tag) | Q | ⇄ |
| Pausa | Esc / P | II |

**Controle de videogame** (nomes do Xbox): analógico ou direcional para mover, A pula, X ataca, Y especial, B esquiva, RB técnica, LB troca, RT golpe máximo, LT defende, Start pausa. Nos menus, A confirma e B volta.

## Conteúdo
- **3 heróis com troca em tempo real**: Ren (fogo, lâmina), Yuki (gelo, magia à distância), Kuro (sombra, lâminas duplas). Cada um tem combo, lançador, golpe aéreo, especial e golpe máximo próprios (Chuva de Cometas, Zero Absoluto, Dragão Sombrio). Quem está no banco regenera vida; quem entra dá um golpe de entrada.
- **Elementos**: fogo queima, sombra envenena, gelo congela.
- **7 inimigos + 3 chefes**: ninja, ronin (armadura), oni vermelho (investida), oni roxo (mago), lanterna assombrada (kamikaze voadora), fantasma, kitsune (teletransporte). Chefes: Kagero (investidas e corte triplo), Umbra (teleporte e pilares sombrios telegrafados), Gorramu (ondas de choque, esmagar, invoca lanternas). Todos ganham fúria abaixo de 50% de vida.
- **Capítulo 2 — Universo do Véu** (pack Universo): fases 4–6 (Templo Dourado, Cemitério do Shogun, Céu do Dragão Lunar) com fundos de parallax próprios, **27 monstros novos** (slimes que pulam e se dividem, goblins, cogumelos-bomba, esqueletos arqueiros, zumbis, cavaleiros, fogos-fátuos, olhos arcanos, wyverns, trolls que regeneram, golens…), 3 meio-chefes e **5 chefes**: Colosso de Pedra Ancestral, Lich do Véu Eterno, Shogun Kurogane, Asmor (Demônio Alado) e o Dragão Lunar. Golpes novos de chefe: rajada de orbes, chuva de meteoros/pedras telegrafada, sopro de fogo, onda no chão, invocação.
- **Expansão (pack de assets expandido)**: **14 heróis novos jogáveis** — Akira (fogo), Hotaru (gelo), Nami (sombra), Hayate (vento, arqueiro), Raiden (raio), Hana (luz, cura), Tsubaki (espírito), Shiro (fogo-fátuo), Sakura (pétalas), Daichi (terra), Rin (sangue), Jun (dragão), Touya (alquimia, bombas) e Goro (oni). Cada um tem kit de luta (lâmina, pesado, lutador, mago, arqueiro, bombardeiro), especial e golpe máximo próprios (chuva, onda, fera, nova) e efeito elemental (crítico, roubo de vida, atordoar, queimar, ignorar armadura…).
- **Movimentos avançados (todos os heróis)**: defesa com escudo elemental; **aparar** no tempo certo atordoa quem está perto, dá SP, deixa o tempo lento e devolve projéteis; **esquiva perfeita** com câmera lenta; após aparar/esquivar, 1,5 s de **contra-ataque** (+50% de dano); **golpe carregado** em dois níveis que quebra armadura; **corrida** com **investida**; **mergulho** que cria onda de choque ao cair; **assistência**: um parceiro do banco entra, lança os inimigos para o alto e volta (recarga de 7 s).
- **Dojo do Véu**: o ouro das fases fica guardado e compra melhorias permanentes para a equipe — Vigor (+8% vida), Lâmina afiada (+6% dano), Couraça (−5% dano recebido) e Espírito desperto (+10 SP no início), 5 níveis cada.
- **Mapa do Véu**: trilha com uma bolinha por fase (cor e letra do rank conquistado, número nas liberadas, cadeado nas bloqueadas) e a Arena no fim. O fundo muda conforme a fase escolhida e um painel mostra chefe, tipos de inimigo, melhor rank/pontuação e a recompensa da fase. No celular: toque numa bolinha e toque de novo (ou em JOGAR).
- **Desafios e heróis secretos**: o jogo começa com Ren, Yuki e Kuro; os outros 14 heróis são liberados por desafios, e mais 9 desafios dão ouro. Veja tudo (com barra de progresso) em **Desafios** no título.

| Desafio | Recompensa |
|---|---|
| Concluir as fases 1, 2, 3, 4 e 6 | Akira, Hotaru, Raiden, Daichi, Goro |
| Combo de 30 / 60 golpes | Nami / Rin |
| Aparar 10 golpes · 10 esquivas perfeitas | Hayate · Shiro |
| Fase com menos de 60 de dano | Hana |
| Derrotar 300 inimigos | Tsubaki |
| Rank S numa fase | Sakura |
| 15 golpes carregados no nível máximo | Touya |
| Onda 10 da Arena | Jun |
| 20 assistências · 30 mergulhos · 5 melhorias no Dojo · 10 chefes · rank S em 4 fases · fase 7 · onda 20 · 1500 inimigos · 10 objetivos de área | 150 a 600 de ouro |

- **Celular deitado e em pé**: a tela é desenhada na resolução real do aparelho (texto e pixel-art nítidos). Deitado, o jogo ocupa a tela toda e os controles vão para as bordas; em pé, o placar fica em cima, o jogo no meio e controles grandes embaixo, sem tampar a luta.
- **Escolha de equipe**: no título, “Equipe” abre a grade com os 17 heróis; escolha até 3 (fica salvo).
- **Fase 7 — Lago das Lanternas**: Golem de Musgo, Gárgula, Wyvern Escarlate e o chefe **Mizuchi, Serpente do Lago**, com tartarugas de pedra no caminho. As fases 2, 3, 5, 6 e a arena ganharam os panoramas novos do pack.
- **10 fases + Torre do Véu + Arena do Véu** (ondas sem fim, chefe a cada 5 ondas, alternando 14 chefes), 3 dificuldades, rank S/A/B/C, progresso salvo no navegador.
- Juiciness: hitstop, tremor de tela, flash branco, números de dano, críticos, contador de combo, partículas, malabarismo (juggle) com quique.
- Caixas quebráveis com itens: coração, poções, estrela (dano x1,6), pergaminho (SP da equipe), gemas e baú do chefe.

## Assets
`tools/cut_v2.py` recorta o `concept_sheet.png` do pack (fundo removido por chave de cor) e gera
`assets/atlas.png` + `assets/atlas.js` (102 sprites) e `assets/bg_town.png` (panorama do topo da folha).

```
python3 tools/cut_v2.py caminho/concept_sheet.png assets
```

`tools/cut_universe.py` recorta a prancha do pack Universo (`full_universe_atlas_concept.png`) em
`assets/atlas2.png` + `assets/atlas2.js` (43 sprites, guardando só os componentes de cada desenho para
não puxar pedaços dos vizinhos) e `assets/bg_band1-3.png` (fundos de parallax).

```
python3 tools/cut_universe.py caminho/full_universe_atlas_concept.png assets
```

`tools/cut_expansion.py` recorta as duas pranchas do pack expandido (`concept_art/expanded_atlas_concept_1.png`
e `_2.png`) em `assets/atlas3.png` + `assets/atlas3.js` (47 sprites: poses dos 14 heróis, criaturas,
efeitos) e `assets/pano_*.png` (6 panoramas).

```
python3 tools/cut_expansion.py caminho/expanded_atlas_concept_1.png caminho/expanded_atlas_concept_2.png assets
```

Os 14 heróis da expansão têm **só 1 a 5 poses** cada (parado, ataque, conjuração). O resto da animação
(corrida, pulo, dano, golpes do combo) é procedural: inclinação, esmagar/esticar, balanço e um arco de
golpe na cor do elemento. Ficam jogáveis e distintos, mas menos fluidos que Ren/Yuki/Kuro. Quando vierem
folhas de animação de verdade (idle, run, jump, attack_1/2, special, cast, hurt, dodge, death — como o
`docs/ASSET_PIPELINE.md` do pack recomenda), basta trocar as caixas em `HERO_FRAMES` no recortador.

**Limitações honestas do pack**: a folha é uma arte de apresentação, não uma spritesheet técnica.
Os heróis têm ~11 quadros cada (idle x4, 3 ataques, conjuração, pulo, dano, derrota) e não têm
quadros de corrida — a corrida reaproveita o idle mais rápido. Os inimigos têm **uma pose só**; a
animação deles é procedural (balanço, inclinação, esmagar/esticar, flash). Para os outros 18 heróis
da v1 virarem 2D, é preciso arte nova no mesmo estilo.

**Arte da v10.** O Capítulo 3, a Torre e a Sala de Treino foram pintados por código, sem arte de terceiros. Os geradores
ficam em `tools/`: `cenarios.py` (fundos das fases 8 a 10), `pecas_c3.py` (monstros, chefes e objetos do Capítulo 3),
`torre.py` (alas, relíquias e a Kanehime), `treino.py` (sala e boneco) e `icones.py` (ícones do aplicativo). Os ideogramas
de `assets/kanji.png` saem de `tools/kanji.py` e usam a fonte Yuji Boku, de Kinuta Font Factory, sob licença SIL OFL 1.1.

## Áudio (100% autoral)
Todo o som do jogo é criado pelo próprio projeto, sem samples nem músicas de terceiros.

**Trilha sonora** (`src/musica.js`). Dezesseis composições originais, quase todas em escalas japonesas, tocadas por
síntese no navegador. Os instrumentos são koto e shamisen (corda Karplus-Strong), kokyū, shakuhachi, horagai
(trompa de concha), shō, coro, baixo, vidro, sino de templo, bigorna e tambores (odaiko, okedo, shime e mokugyo),
com reverb gerado no próprio código. Nada é baixado.

| Faixa | Onde toca | Andamento |
|---|---|---|
| `titulo` | menus | 72 bpm |
| `mapa` | mapa e placar | 88 bpm |
| `vila` | vilas | 100 bpm |
| `treino` | Sala de Treino | 96 bpm |
| `batalha1` / `batalha2` | capítulo 1 / capítulo 2 e Arena | 138 / 124 bpm |
| `neve` / `forja` / `palacio` | fases 8, 9 e 10 (a última em compasso de valsa) | 96 / 132 / 144 bpm |
| `torre` | Torre do Véu | 122 bpm |
| `chefe` / `chefe2` / `final` | chefes do capítulo 1 / dos demais / Omote | 152 / 146 / 150 bpm |
| `epilogo` | depois do chefe final | 66 bpm |
| `vitoria` / `derrota` | fim da fase | vinhetas curtas |

A base toca sempre, a camada de luta sobe quando há inimigos e a de clímax entra com estilo alto ou com o chefe
abaixo de metade da vida. A música fica mais baixa na pausa. Em **Configurações → Música** dá para desligar só a
trilha. Os efeitos continuam ligados.

**Efeitos** (`tools/compor_sfx.py` → `assets/sfx/`, WAV mono 32 kHz). Todos são gerados por síntese:
ruído filtrado, osciladores com envelope de tom, parciais inarmônicos para metal e sino, e corda dedilhada.
Para regerar, rode `python3 tools/compor_sfx.py` (precisa de numpy).
- Espada, acertos leves e pesados, crítico, armadura, aparar e derrota de inimigo.
- **Disparos com timbre por elemento**: fogo, gelo, raio, vento, sombra, luz e terra. Bombas e projéteis
  sem elemento usam um som de orbe. Projéteis inimigos soam mais baixos.
- Explosões, pulo, dano no herói, golpe máximo, moedas, brilho mágico e botões de menu (mover, confirmar
  e negar).

Os grupos alternam variações com tom aleatório de 0,94 a 1,06. O mesmo som não se empilha no mesmo instante,
e os disparos têm intervalo mínimo de 70 ms. Um compressor no fim do mix segura os picos. Os golpes têm corpo
nos médios para soarem bem em alto-falante de celular.

## Testes
```
python3 -m http.server 8765 &
node tests/edicao10.js # reações, truques dos monstros, Capítulo 3 (clima, objetivos, chefes, epílogo) e o mapa que rola
node tests/torre.js    # portas, salas, encontros, relíquias, maldições, subida guardada e a chefe do topo
node tests/treino.js   # toda prova tem solução, faixas, prêmios e emendas do combo
node tests/cinema.js   # entrada e queda dos chefes, placar, marcas e trajes
node tests/celular.js  # instalação, jogo sem internet e ajuste dos botões de toque (sobe um servidor próprio)
node tests/fluidez.js  # golpes e notas no trabalhador (com e sem ele), preparo atrás das portas e passo em telas de 60, 120 e 30 quadros
node tests/macaco.js   # teclas e toques sorteados em todos os modos: nada pode dar erro (aceita uma semente: node tests/macaco.js 42)
node tests/edicao9.js  # quadros dos monstros, golpe-assinatura dos 10 chefes em 3 fases, objetivos, história, controle e código do progresso
node tests/smoke.js    # bot joga as fases 1–3 e a arena, procura erros de página
node tests/universo.js # bot joga as fases 4–6 (pack Universo) e a arena
node tests/mobile.js   # toque em navegador com emulação de celular deitado e em pé (título → mapa → jogar → joystick e Z)
node tests/herois.js   # os 17 heróis: combo, lançador, especial e máximo causam dano
node tests/expansao.js # fase 7, fases 2/5 e arena com equipes da expansão
node tests/audio.js     # os efeitos carregam e tocam nos golpes, impactos, esquiva, especial e derrota
node tests/musica.js    # faixa certa por cena e por chefe, camadas, partituras, afinação, volume e botão Música
node tests/combate.js  # bênçãos, elites, barris, revezamento dos inimigos, dicas e toque nos cartões
node tests/golpes.js   # combo de 4, arremates, golpes por seta, combo aéreo, lista de golpes e folhas de sprites
node tests/movimentos.js # aparar, defesa, devolver projétil, carga, corrida, mergulho, esquiva, assistência, Dojo
```

No repositório os arquivos gerados não são versionados (estão no `.gitignore`): rode `python3 tools/offline.py` para criar o **Ronin-do-Veu.html** e `python3 tools/exportar.py` para gerar a pasta **sprites/** com as folhas PNG e a galeria.
