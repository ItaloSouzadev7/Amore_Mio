# Quarto da Selene

Experiência interativa 3D em primeira pessoa construída com **Three.js** e **GSAP**, pensada com carinho para dispositivos móveis (toque vertical prioritário) e desktop.

Ao abrir a página, você começa do lado de fora da porta fechada, com a plaquinha balançando e uma luz quente passando por baixo. Ao tocar na maçaneta, a porta se abre, a câmera entra no quarto, olha para a Lua pela janela e libera a exploração de 9 cantinhos especiais.

## Estrutura de Pastas e Arquivos

```text
Amore_Mio/
├── index.html               # Página principal semântica e tags Open Graph
├── README.md                # Documentação do projeto
├── CHANGELOG.md             # Histórico de versões
├── css/
│   └── estilo.css           # Estilos responsivos (mobile-first), HUD e modais
├── js/
│   ├── quarto.js            # Cena 3D, iluminação, controles e 9 objetos interativos
│   ├── animacoes.js         # Coreografias GSAP, abertura da porta e efeitos contínuos
│   └── sons.js              # Motor de áudio (Web Audio API + suporte opcional a MP3)
├── modelos/
│   ├── quarto.glb           # Estrutura do quarto
│   ├── cama.glb             # Cama de casal
│   ├── pc-gamer.glb         # Setup gamer
│   ├── manetes.glb          # Controles preto e branco
│   └── moto.glb             # Miniatura da moto
├── texturas/
│   ├── madeira.webp         # Textura do piso e móveis
│   ├── parede.webp          # Textura das paredes
│   ├── cobertor.webp        # Textura do cobertor
│   └── tapete.webp          # Textura do tapete central
├── audio/
│   ├── musica.mp3           # Trilha ambiente suave
│   ├── porta.mp3            # Efeito sonoro da porta
│   └── boa-noite-italo.mp3  # Efeito de encerramento
└── imagens/
    ├── lua.webp             # Arte da Lua
    └── capa-do-link.webp    # Imagem de pré-visualização (og:image)
```

## Como Rodar Localmente

1. **Via arquivo local (`file://`)**: basta abrir o `index.html` diretamente no navegador. O projeto possui fallback procedural automático para texturas, modelos e áudio caso o navegador bloqueie requisições locais por política de CORS.
2. **Via servidor local (recomendado)**: execute um servidor estático simples na pasta raiz do projeto:

```bash
npx serve .
```

ou com Python:

```bash
python -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador (ou pelo IP local no celular).

## Como Publicar no GitHub Pages

1. Envie todos os arquivos para um repositório no GitHub.
2. No repositório, acesse **Settings > Pages**.
3. Em **Build and deployment**, selecione a branch principal (ex: `main`) e a pasta `/ (root)`.
4. Salve e aguarde alguns instantes para receber o link público.

## Configurar o Botão do WhatsApp

No topo do arquivo `js/quarto.js`, localize a constante:

```js
const WHATSAPP_NUMBER = '';
```

- Se deixar vazio (`''`), o botão **"Contar pro Italo que entrei"** copia a mensagem automaticamente para a área de transferência e exibe a confirmação na tela.
- Se preencher com DDI + DDD + número (ex: `'5511999999999'`), o botão abre diretamente a conversa no WhatsApp (`wa.me`) com a mensagem pronta.

## Música Opcional na Caixa de Som (`audio/mega-hair.mp3`)

Ao tocar na caixa de som dentro do quarto, o sistema tenta reproduzir o arquivo `audio/mega-hair.mp3` sincronizando a animação dos alto-falantes com a batida da música.

- Para usar a faixa real, basta colocar um arquivo MP3 com o nome exato `mega-hair.mp3` dentro da pasta `audio/`.
- Caso o arquivo não esteja presente na pasta `audio/`, ocorre um fallback automático e transparente para o refrão instrumental sintetizado via Web Audio API a 133 BPM.
