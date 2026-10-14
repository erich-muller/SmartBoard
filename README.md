# SmartBoard 🎓

Web application interativa moderna para professores conduzirem aulas, anotações e atividades dinâmicas.

---

## 🚀 Funcionalidades Implementadas

### 1. Whiteboard Infinito
- **Largura fixa e altura dinâmica**: a página cresce automaticamente conforme o professor anota e rola a tela para baixo.
- **Navegação fluida**: suporte a zoom (20% a 400%), ajuste automático à tela (`Fit`), navegação por pan segurando a barra de `Espaço` ou ferramenta `Mão (M)`. Suporte completo a gestos de pinça (pinch-to-zoom) no touch/iPad/tablet.

### 2. Fundos Customizáveis & Multi-Páginas
- **Presets de Cor**: Papel Branco, Creme, Azul Claro, Menta, Rosa, Lavanda, Lousa Verde e Lousa Escura, além de seletor nativo para qualquer cor personalizada.
- **Pautas & Texturas Guia**:
  - Liso
  - Pautado (com margem escolar vermelha)
  - Quadriculado
  - Milimetrado
  - Pontos (Dotted)
  - Círculos
  - Isométrico (ideal para geometria espacial e física)
  - Controle deslizante para densidade/espaçamento da grade.
- **Multi-páginas no mesmo documento**: crie, duplique, reordene, renomeie e exclua páginas. Cada página possui suas próprias dimensões e fundo.

### 3. Kit de Ferramentas
- **Mover e Selecionar (`V`)**: seleção de elementos, caixa delimitadora com redimensionamento nos 8 cantos/lados, alça de rotação e seleção em lote por retângulo (*marquee*).
- **Caneta Suave (`P`)**: escrita vetorial suave via algoritmo `perfect-freehand` sensível a pressão (caneta/stylus).
- **Marca-Texto (`H`)**: traço translúcido para destacar palavras e figuras.
- **Borracha (`E`)**: apaga traços vetoriais ao passar o cursor sobre eles.
- **Formas Geométricas (`R`)**:
  - Retângulo, Círculo/Elipse, Triângulo, Linha, Seta e Seta Dupla.
  - Tecla `Shift` para manter proporção (círculo perfeito, quadrado, ângulo reto) e `Alt` para desenhar a partir do centro.
- **Caixa de Texto (`T`)**: suporte completo a Markdown Flavored (GitHub) e fórmulas em TeX/LaTeX.
- **Mão / Pan (`M` ou Espaço)**: navega pela tela rapidamente.

### 4. Elementos Editáveis & Snaps Inteligentes
- **Totalmente vetoriais**: todos os elementos podem ser reposicionados, escalados e rotacionados.
- **Snaps de Ângulo**: rotação automática a cada 15° com indicador visual em tempo real (pressione `Alt` para rotação livre).
- **Snaps de Encaixe**: guias magnéticas azuis para alinhamento automático de bordas e centros entre elementos.
- **Barra de Propriedades Contextual**:
  - Cor do traço e seletor personalizado.
  - Cor de preenchimento (com suporte a transparente).
  - Espessura do traço e estilo (contínuo, tracejado, pontilhado).
  - Opacidade (10% a 100%).
  - Tamanho da fonte e cor do texto.
  - Travar elemento (`Lock`), duplicar, excluir e ordenação de camadas (trazer para frente, enviar para trás).

### 5. Suporte a Markdown & TeX
- Equações matemáticas KaTeX inline (`$E = mc^2$`) e em bloco (`$$\int_0^1 f(x)\,dx$$`).
- Caixas de aviso estilizadas no estilo GitHub:
  - `> [!NOTE]`
  - `> [!TIP]`
  - `> [!IMPORTANT]`
  - `> [!WARNING]`
  - `> [!CAUTION]`
- Realce de sintaxe em blocos de código (`highlight.js`).
- Listas, tabelas, negrito, itálico e links.

### 6. Incorporação de Imagens e Páginas Interativas (Iframes)
- **Imagens**: upload direto do computador, colar URL de imagem ou arrastar e soltar (drag & drop) diretamente sobre o quadro.
- **Páginas Inteiras / Iframes**:
  - Anexe ferramentas como **Desmos Calculadora Gráfica**, **GeoGebra**, **PhET Simulações Interativas**, **Wikipédia** ou qualquer website.
  - **Modo Interagir vs. Modo Mover**: botão de alternância que ativa o escudo de proteção para redimensionar ou destrava o ponteiro para o professor interagir ao vivo com a simulação durante a aula.

### 7. Persistência & Exportação
- **Auto-salvamento**: armazenamento automático local no navegador via IndexedDB.
- **Exportação / Importação**: exporte a aula em arquivo `.smartboard.json` para levar para outras salas ou compartilhar com outros professores.

---

## 🛠️ Tecnologias Utilizadas

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Zustand](https://github.com/pmndrs/zustand) (Gerenciamento de estado e histórico de Undo/Redo)
- [perfect-freehand](https://github.com/steveruizok/perfect-freehand) (Traçados suaves de caneta vetorial)
- [KaTeX](https://katex.org/) + [remark-math](https://github.com/remarkjs/remark-math) + [rehype-katex](https://github.com/remarkjs/rehype-katex)
- [react-markdown](https://github.com/remarkjs/react-markdown) + [remark-gfm](https://github.com/remarkjs/remark-gfm)
- [Lucide Icons](https://lucide.dev/)
- [idb-keyval](https://github.com/jakearchibald/idb-keyval)
- [@fontsource/nunito](https://fontsource.org/fonts/nunito)

---

## 💻 Como Rodar o Projeto

```bash
# Instalar dependências (caso necessário)
npm install

# Iniciar o servidor de desenvolvimento
npm run dev

# Compilar para produção
npm run build
```

