# SmartBoard

Quadro digital para professores **criarem** suas aulas. Tudo o que é inserido no quadro é um elemento editável: as opções de uma ferramenta aparecem antes de criar e continuam ajustáveis depois, no mesmo painel de propriedades e, quando faz sentido, por alças no próprio elemento (o volume de líquido numa vidraria, o foco de uma lente, a leitura de um termômetro).

```bash
npm install
npm run dev
```

## Áreas e ferramentas

O quadro sempre mostra as ferramentas essenciais. Cada área acrescenta as suas.

| Área | Criação | Apoio |
| --- | --- | --- |
| Geral | Caneta, marca-texto, texto (Markdown e LaTeX), formas, polígonos, curvas, imagens, páginas incorporadas | Borracha, seleção, laço |
| Matemática | Sólidos geométricos, plano cartesiano (xy e xyz) | Régua, transferidor, compasso, calculadora |
| Física | Componentes de circuito e fios, espelhos e lentes, superfícies, molas e polias | Calculadora |
| Química | Vidrarias graduadas, modelo atômico, elemento químico, equação química (mhchem) | Tabela periódica, calculadora |

- **Ferramentas de criação** produzem elementos editáveis antes e depois de criados.
- **Ferramentas de apoio** (réguas, calculadoras, tabelas) não criam elementos.

Clique para inserir com o tamanho padrão ou arraste para definir o tamanho. `Shift` mantém a proporção e `Alt` desenha a partir do centro. Também é possível arrastar uma ferramenta da barra direto para a página. Um duplo clique entra no modo de edição: texto, pontos de um polígono ou curva, ou um interruptor do circuito.

## Atalhos

| Tecla | Ação |
| --- | --- |
| `V` `M` `P` `H` `E` `T` `R` | Selecionar, mover tela, caneta, marca-texto, borracha, texto, formas |
| `L` `N` `B` | Laço, polígono, curva |
| `Espaço` (segurar) | Mover tela |
| `Ctrl Z` / `Ctrl Shift Z` | Desfazer / refazer |
| `Ctrl C` `Ctrl V` `Ctrl D` | Copiar, colar, duplicar |
| `+` `-` `0` | Zoom e ajustar à tela |
| `?` | Todos os atalhos |

## Arquitetura

```
src/
  core/          registro de plugins e carregamento externo
  sdk/           API pública para plugins (tipos, helpers de ferramentas, store)
  store/         documento, histórico, preferências e persistência
  canvas/        página, renderização de elementos, overlay de seleção
  interaction/   seleção, transformação e navegação (genéricos)
  ui/            cabeçalho, barra de ferramentas, inspetor, diálogos, controles
  plugins/
    basic/       ferramentas essenciais (obrigatório)
    math/        sólidos, plano, instrumentos e calculadora
    physics/     circuitos, óptica e mecânica
    chemistry/   vidrarias, átomo, elemento, equação e tabela periódica
  styles/        tokens de design, shell e canvas
```

O núcleo não conhece nenhum tipo de elemento específico. Cada plugin registra:

- **elementos**: renderização, campos editáveis, alças, edição de vértices e regras de redimensionamento;
- **ferramentas**: de criação, de desenho ou de apoio, com atalhos e opções;
- **áreas**: quais ferramentas aparecem em cada disciplina;
- **painéis**, **comandos**, **snaps** e **tratadores de arrastar e soltar**.

Os plugins nativos usam exatamente a mesma API disponível para a comunidade. Veja [docs/PLUGINS.md](docs/PLUGINS.md) para criar o seu e [examples/plugins/thermometer.js](examples/plugins/thermometer.js) para um exemplo completo, sem etapa de build.

## Persistência

O quadro é salvo automaticamente no navegador (IndexedDB). Pelo menu é possível salvar uma cópia `.smartboard.json` e abri-la em outro computador. Elementos de plugins ausentes são preservados no arquivo e aparecem como um marcador até que o plugin seja instalado.

## Publicação

Cada push em `master` publica o app no GitHub Pages pelo workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml). Ele também pode ser disparado à mão na aba Actions. Os caminhos do build são relativos (`base: './'`), então o mesmo build funciona em qualquer subcaminho ou domínio.

## Tecnologias

React 19, TypeScript, Vite, Zustand, perfect-freehand, KaTeX (com mhchem), react-markdown e Lucide.
