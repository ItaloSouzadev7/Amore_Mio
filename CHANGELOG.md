# Changelog

Todas as mudanças notáveis deste projeto estão documentadas neste arquivo.

## [2.1.0] - 2026-12-13

- Carta animada ao completar os 14 cantinhos, com a pergunta final revelada após a leitura.
- Releitura pelo contador e prioridade da surpresa quando a luminária é a última descoberta.

## [2.0.1] - 2026-12-13

- Carregamento paralelo de modelos, texturas e scripts com indicação de progresso desde a entrada.
- O corredor é renderizado primeiro. O interior e as sombras passam a ser renderizados ao tocar na maçaneta.
- Materiais e modelos alternativos após cinco segundos de espera por recurso. O botão de nova tentativa aparece se um script falhar ou a abertura demorar mais de doze segundos.

## [2.0.0] - 2026-12-13

- Suíte de 10 × 8 m com cama king, iniciais do casal, penteadeira de vidro, closet, TV, Alexa e área gamer.
- Paleta de azul acinzentado, marfim, madeira e champagne. A Alexa alterna a iluminação romântica.
- Entrada cinematográfica, visão de 360 graus, aproximação por toque, retorno à vista anterior e 14 descobertas.
- Carta sobre o quarto do casal disponível pela luminária e surpresa ao completar as descobertas.
- Gravação de Mega Hair com 32,45 segundos, análise de graves e controle de reprodução por toque.
- Modelos GLB integrados à cena, reflexos planares adaptativos e sombras de contato.
- Bibliotecas locais, prévias da experiência e configuração do WhatsApp em js/cantinhos.js.

## [1.1.0] - 2026-12-13

- Adicionado efeito "ledzao" RGB no PC Gamer ao interagir, com aumento de brilho no gabinete, monitor, teclado e mouse, aceleração das ventoinhas e ciclo suave de cores HSL (vermelho, magenta, roxo e azul elétrico).
- Atualizada a mensagem do objeto `pc_gamer`.
- Adicionado suporte opcional para reprodução de `audio/mega-hair.mp3` na caixa de som, com análise de batida em tempo real e fallback automático para o refrão sintetizado em Web Audio API.
- Adicionados `README.md` completo e `CHANGELOG.md` em português.

## [1.0.0] - 2026-12-13

- Lançamento inicial do Quarto da Selene com estrutura modular (`index.html`, `css/`, `js/`, `modelos/`, `texturas/`, `audio/`, `imagens/`).
- Cena 3D em primeira pessoa com Three.js e GSAP, iluminação noturna, partículas de poeira e vaga-lumes.
- Sequência de abertura na porta com maçaneta interativa e plaquinha balançando.
- 9 objetos interativos com contador de descobertas, áudio MP3/Web Audio API e carta final ao desligar o abajur.
