# 🎨 Telas do Protótipo Stitch — Sonora FM (Hub Musical)

Este diretório contém os artefatos visuais (screenshots em alta resolução) e o código-fonte original extraído via **Stitch MCP** para o projeto **Hub Musical Multiplataforma** (`ID: 6264040318396843630`).

Todas as telas foram convertidas e implementadas em **Bootstrap 5.3** responsivo no projeto.

---

## 📱 Catálogo de Telas & Imagens

| # | Nome da Tela | Dispositivo | ID Stitch | Screenshot Local | Implementação Bootstrap 5.3 |
|---|---|---|---|---|---|
| **01** | Sonic Fluidity - Menu Principal (Yellow Accents) | Desktop | `608bcb9bad164f74ab4a3a091189a0b1` | [Ver Imagem](images/01_sonic_fluidity_menu_principal_desktop.jpg) | `index.html` |
| **02** | Sonic Fluidity - Biblioteca (Yellow Accents) | Desktop | `d28495f7ac2242aaae01d24b5e696c04` | [Ver Imagem](images/02_sonic_fluidity_biblioteca_desktop.jpg) | `biblioteca.html` |
| **03** | Sonic Fluidity - Descoberta (Yellow Accents) | Desktop | `e6628070d5a84603b8838c1278b9b516` | [Ver Imagem](images/03_sonic_fluidity_descoberta_desktop.jpg) | `descoberta.html` |
| **04** | Sonic Fluidity - Músicas Avaliadas (Mobile) | Mobile | `23f901ab30d44821970ddd284a999f84` | [Ver Imagem](images/04_sonic_fluidity_musicas_avaliadas_mobile.jpg) | `index.html` (Mobile View) |
| **05** | Sonic Fluidity - Biblioteca (Mobile) | Mobile | `72dec9b1033940ba8c10b557eb961390` | [Ver Imagem](images/05_sonic_fluidity_biblioteca_mobile.jpg) | `biblioteca.html` (Mobile View) |
| **06** | Sonic Fluidity - Descoberta (Mobile) | Mobile | `8763dd742da5409caefc49a2f3cfa968` | [Ver Imagem](images/06_sonic_fluidity_descoberta_mobile.jpg) | `descoberta.html` (Mobile View) |
| **07** | Sonic Fluidity - Login (Mobile) | Mobile | `9cf7786f2ac14f8ab145479dca7e7fcc` | [Ver Imagem](images/07_sonic_fluidity_login_mobile.jpg) | `login.html` (Mobile View) |
| **08** | Sonic Fluidity - Login (Desktop) | Desktop | `cffb40680e0d40f7b30aabdfc33e541f` | [Ver Imagem](images/08_sonic_fluidity_login_desktop.jpg) | `login.html` |
| **09** | Sonora FM - Cadastro (Desktop) | Desktop | `47d40b1639404221b44312ec9b5c887f` | [Ver Imagem](images/09_sonora_fm_cadastro_desktop.jpg) | `cadastro.html` |
| **10** | Sonora FM - Cadastro (Mobile) | Mobile | `137bf8a041c54149a437f46b229bdb23` | [Ver Imagem](images/10_sonora_fm_cadastro_mobile.jpg) | `cadastro.html` (Mobile View) |

---

## 🛠️ Detalhes da Estrutura

- **`images/`**: Contém as capturas de tela renderizadas em formato `.jpg` baixadas do Stitch.
- **`raw/`**: Contém o código HTML original retornado pela API do Stitch.
- **Implementações Bootstrap 5.3**:
  - `index.html`: Menu Principal / Músicas Avaliadas com grid de faixas e modal de avaliação.
  - `biblioteca.html`: Perfil de Usuário, métricas em cards, curadoria pessoal de álbuns e insígnias.
  - `descoberta.html`: Deck de visualizador sonoro com analisador de espectro e tendências.
  - `login.html`: Terminal de autenticação responsivo com atalhos para plataformas de streaming.
  - `cadastro.html`: Formulário de registro com validação nativa e seleção de chips de streaming.

