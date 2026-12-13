# Quarto da Selene 🌙

[Entrar no nosso quarto](https://italosouzadev7.github.io/Amore_Mio/)

Um presente do Italo para a Alicia. A suíte em primeira pessoa reúne os detalhes que ela imaginou para a casa dos dois, das iniciais nas almofadas ao espaço de cada um no closet.

![Suíte em tons de azul, marfim e madeira, com cama king e janela panorâmica](imagens/suite.jpg)

## Como explorar

Toque na maçaneta para entrar e liberar o áudio. Arraste para olhar em volta. As estrelas indicam objetos ainda não descobertos. Toque para se aproximar e use **voltar** para recuperar a vista anterior. No computador, use o mouse.

| Cama king | Penteadeira | Área gamer | Closet | Luar |
| --- | --- | --- | --- | --- |
| ![Almofadas A e I](imagens/cama.jpg) | ![Penteadeira de vidro](imagens/vidro.jpg) | ![PC e caixa de som](imagens/setup.jpg) | ![Espaços do casal](imagens/closet.jpg) | ![Quarto à noite](imagens/final.jpg) |

Há 14 descobertas por visita.

- **Cama, janela e luminária**. A luminária abre a carta a qualquer momento. Continue explorando e toque nela de novo para reacender o quarto.
- **PC, manetes e caixa de som**. O PC ativa o RGB. Toque na caixa para tocar o refrão e novamente para parar.
- **Penteadeira e esmaltes**. A gaveta e a iluminação do espelho respondem ao toque.
- **Guarda-roupa, closet e roupinhas**. Abra as portas espelhadas, toque no vão para entrar e explore a prateleira. Use **voltar** para sair.
- **TV, Alexa e moto**. A TV exibe uma cena noturna. A Alexa alterna o modo romântico localmente, sem microfone ou conta externa.

Ao completar os 14 cantinhos, a carta **Pra minha Selene...** aparece uma vez. Leia até a assinatura para revelar a última pergunta. Toque no contador para reler. Se a luminária for a última descoberta, a carta dos 14 cantinhos tem prioridade. Acenda e apague a luminária para abrir a carta dela. Recarregar a página reinicia a experiência.

## Executar

Na pasta do projeto, execute `python -m http.server 8000 --bind 127.0.0.1` e abra [localhost:8000](http://localhost:8000). Use um navegador recente com WebGL e aceleração gráfica. O acesso por HTTP ou HTTPS permite carregar os modelos e analisar as batidas. Abrir diretamente pelo sistema de arquivos pode limitar essas funções.

Site estático em HTML, CSS e JavaScript. Three.js r147, seus complementos e GSAP 3.12.5 ficam em `js/vendor/`, com avisos de licença. Não há etapa de build, servidor de aplicação nem banco de dados.

## Personalizar

| Local | Conteúdo |
| --- | --- |
| `index.html`, `css/estilo.css` | Tela de entrada, controles e carta |
| `js/cantinhos.js` | Textos, carta, WhatsApp, regiões de toque, posições da câmera e ações |
| `js/quarto.js` | Carregamento, navegação, contador e qualidade adaptativa |
| `js/suite.js`, `js/materiais.js` | Arquitetura, acabamentos, luzes e reflexos |
| `js/moveis.js`, `js/gamer.js` | Móveis, closet e equipamentos |
| `js/animacoes.js`, `js/sons.js` | Transições, efeitos visuais e áudio |
| `modelos/`, `texturas/`, `imagens/`, `audio/` | GLBs, materiais, Lua, prévias e gravações |

**WhatsApp.** Em `js/cantinhos.js`, deixe `WHATSAPP_NUMBER` vazio para copiar a mensagem ou informe o número com DDI e DDD, só com dígitos. Nesse caso o botão abre uma conversa com o texto preenchido. O envio depende de quem está usando a página. Um número configurado ficará público no código.

**Música.** A caixa reproduz `audio/mega-hair.mp3`, trecho de *Mega Hair*, de Netto Brito e Luan Pereira, entre 00:25,05 e 00:57,50. O recorte contém duas repetições do refrão e dura 32,45 s. A trilha ambiente diminui durante a reprodução e volta ao parar. Se a faixa falhar, toque novamente para tentar. Para trocar, substitua o arquivo mantendo o nome. A gravação pertence aos respectivos titulares.

## Publicação e testes

No GitHub Pages, publique a raiz da branch `main`. Todos os caminhos de recursos são relativos. Após o deploy, abra o link em uma aba nova e confira a entrada, o áudio, o closet e a carta.

Na versão 2.0.0, o teste em Chromium com Playwright cobriu 360 × 800, 390 × 844, 430 × 932, 768 × 1024 e 1920 × 1080. As telas menores foram simuladas no computador. A cena reduz resolução e frequência de reflexos quando o tempo por quadro aumenta e respeita a preferência do sistema por menos movimento.
