# 🎵 Sonora FM - Backlog de Músicas e Álbuns

## 👤 Identificação / Autor
* **Nome:** João Victor ribeiro da Fonseca

---

## 📝 Descrição do Projeto
O **Sonora FM** é uma aplicação web responsiva projetada para amantes de música gerenciarem e avaliarem o seu histórico de escuta (backlog). A plataforma permite catalogar faixas e álbuns favoritos, atribuir pontuações em estrelas, guardar preferências localmente e explorar novas tendências musicais consumindo dados em tempo real através da API pública do Last.fm.

---

## 🎨 Design System e Protótipo
* **Protótipo no Stich AI:** https://stitch.withgoogle.com/projects/6264040318396843630
* **Framework CSS:** Bootstrap (Justificativa: A escolha do **Bootstrap** justifica-se pelo seu sistema de *grid* responsivo baseado em Flexbox e pela sua ampla biblioteca de componentes UI prontos (*cards*, *modals*, *navbars*), permitindo acelerar a construção da interface do **Sonora FM**. Além disso, a sua fácil integração via CDN e excelente compatibilidade com Sass/SCSS facilitam a personalização do *Design System* roxo/neon, garantindo um *layout* fluído em dispositivos móveis e *desktop* sem requerer uma configuração complexa.)

---

## 🛠️ Tecnologias e Dependências
* **Estruturação:** HTML5 Semântico
* **Estilização:** Bootstrap 5.3 + Sass (SCSS)
* **Lógica / DOM:** JavaScript Vanilla (ES6+)
* **Bibliotecas JS:** jQuery (com plugin de máscara/interatividade)
* **API Pública:** API REST do Last.fm (Justificativa:A escolha da API pública do Last.fm justifica-se por oferecer acesso gratuito a um acervo completo de metadados de músicas, álbuns e artistas em formato JSON. Ela permite consultar faixas populares em tempo real, realizar buscas instantâneas e explorar gêneros musicais, viabilizando o consumo assíncrono via fetch/async-await para enriquecer a experiência do Sonora FM e manter o backlog dinâmico sem requerer autenticação complexa (OAuth).)  (`chart.gettoptracks`, `track.search`, `tag.gettoptracks`) 
* **API Fake / Persistência:** JSON Server & Web Storage (`localStorage`)

---

## 🚀 Link para o Site em Produção
* **GitHub Pages:** a partir da Entrega 3

---

## ⚙️ Instruções de Execução

### Pré-requisitos
* Node.js e NPM instalados
* Navegador web moderno (extensão **Live Server** no VS Code para execução local)

### Passos para rodar localmente
1. **Clonar o repositório:**
   ```bash
   git clone https://github.com/Victorrs11/diaro-musical.git
   cd diaro-musical
   ```
2. **Instalar as dependências:**
   ```bash
   npm install
   ```
3. **Executar a aplicação:**
   * Abra a pasta `diaro-musical` no VS Code e inicie o `index.html` com o **Live Server**.
   * *(Opcional)* Caso edite algum arquivo em `scss/`, recompile o CSS com `npm run build:css`.

---

## 📱 Telas da Aplicação

> Referências visuais (desktop e mobile) catalogadas em [`docs/stitch/images/`](docs/stitch/images/):

| Página | Desktop | Mobile |
| :--- | :--- | :--- |
| **Menu Principal / Avaliados** (`index.html`) | [Desktop](docs/stitch/images/01_sonic_fluidity_menu_principal_desktop.jpg) | [Mobile](docs/stitch/images/04_sonic_fluidity_musicas_avaliadas_mobile.jpg) |
| **Perfil & Biblioteca** (`biblioteca.html`) | [Desktop](docs/stitch/images/02_sonic_fluidity_biblioteca_desktop.jpg) | [Mobile](docs/stitch/images/05_sonic_fluidity_biblioteca_mobile.jpg) |
| **Descoberta** (`descoberta.html`) | [Desktop](docs/stitch/images/03_sonic_fluidity_descoberta_desktop.jpg) | [Mobile](docs/stitch/images/06_sonic_fluidity_descoberta_mobile.jpg) |
| **Login** (`login.html`) | [Desktop](docs/stitch/images/08_sonic_fluidity_login_desktop.jpg) | [Mobile](docs/stitch/images/07_sonic_fluidity_login_mobile.jpg) |
| **Cadastro** (`cadastro.html`) | [Desktop](docs/stitch/images/09_sonora_fm_cadastro_desktop.jpg) | [Mobile](docs/stitch/images/10_sonora_fm_cadastro_mobile.jpg) |

---

## ✅ Checklist de Indicadores

#### RA1 - Utilizar Frameworks CSS para estilização de elementos HTML e criação de layouts responsivos.

- [x] ID 01 - Prototipa interfaces adaptáveis para no mínimo os tamanhos de tela mobile e desktop, usando ferramentas de design tradicionais (Figma, Quant UX ou Sketch) ou IA (Stitch).
- [x] ID 02 - Implementa layout responsivo com Framework CSS (Bootstrap, Materialize, Tailwind + DaisyUI) usando Flexbox ou Grid do próprio framework.
- [x] ID 03 - Implementa layout responsivo com CSS puro, usando Flexbox ou Grid Layout.
- [x] ID 04 - Utiliza componentes prontos de um Framework CSS (ex.: card, button) e componentes JavaScript do framework (ex.: modal, carousel).
- [x] ID 05 - Cria layout fluido usando unidades relativas (vw, vh, %, em, rem) no lugar de unidades fixas (px).
- [x] ID 06 - Aplica um Design System consistente (cores, tipografia, padrões de componentes) em toda a aplicação.
- [x] ID 07 - Utiliza Sass (SCSS) com ou sem framework, aplicando variáveis, mixins e funções para modularizar o código.
- [x] ID 08 - Aplica tipografia responsiva (media queries mobile first) ou tipografia fluida (função clamp() + unidades relativas).
- [x] ID 09 - Aplica técnicas de responsividade de imagens usando CSS (object-fit, containers com unidades relativas).
- [x] ID 10 - Otimiza imagens usando formatos modernos (WebP) e carregamento adaptativo (srcset, picture, ou parâmetros do Cloudinary).

#### RA2 - Realizar tratamento de formulários e aplicar validações customizadas no lado cliente.

- [ ] ID 11 - Implementa validação HTML nativa (campos obrigatórios, tipos, limites de caracteres) com mensagens de erro/sucesso no lado cliente.
- [ ] ID 12 - Aplica expressões regulares (REGEX) para validações customizadas (e-mail, telefone, datas, etc.)
- [ ] ID 13 - Utiliza elementos de seleção em formulários (checkbox, radio, select) para coleta de dados.
- [ ] ID 14 - Implementa leitura e escrita no Web Storage (localStorage/sessionStorage) para persistir dados localmente.

#### RA3 - Aplicar ferramentas para otimização do processo de desenvolvimento web.

- [x] ID 15 - Configura ambiente com Node.js e NPM para gerenciamento de pacotes e dependências.
- [x] ID 16 - Utiliza boas práticas de versionamento no Git/GitHub (branch main ou branches específicos, uso de .gitignore).
- [ ] ID 17 - Mantém um README.md padronizado, conforme template da disciplina, com checklist preenchido.
- [ ] ID 18 - Organiza arquivos do projeto de forma modular, seguindo padrão de exemplo fornecido.
- [ ] ID 19 - Configura linters e formatadores (ESLint, Prettier) para manter qualidade e padronização do código.

#### RA4 - Aplicar bibliotecas de funções e componentes em JavaScript para aprimorar a interatividade de páginas web.

- [ ] ID 20 - Utiliza jQuery para manipulação do DOM e interatividade (eventos, animações, manipulação de elementos)
- [ ] ID 21 - Integra e configura um plugin jQuery relevante (ex.: jQuery Mask Plugin).

#### RA5 - Efetuar requisições assíncronas para uma API fake e APIs públicas, permitindo a obtenção e manipulação de dados dinamicamente.

- [ ] ID 22 - Realiza requisições assíncronas para uma API fake (ex.: JSON Server) para persistir dados de um formulário.
- [ ] ID 23 - Realiza requisições assíncronas para uma API fake para exibir dados na página.
- [ ] ID 24 - Realiza requisições assíncronas para APIs públicas reais (OpenWeather, ViaCEP etc.), exibindo os dados e tratando erros.
