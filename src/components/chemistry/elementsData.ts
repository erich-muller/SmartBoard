export type ElementCategory =
  | 'alkali'
  | 'alkaline-earth'
  | 'transition'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export type PhysicalState = 'solid' | 'liquid' | 'gas' | 'unknown';

export interface ChemicalElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  period: number;
  group: number;
  category: ElementCategory;
  state: PhysicalState;
  electronegativity: number | null;
  shells: number[];
  config: string;
  summary: string;
}

export const CATEGORY_LABELS: Record<ElementCategory, string> = {
  alkali: 'Metais Alcalinos',
  'alkaline-earth': 'Metais Alcalino-terrosos',
  transition: 'Metais de Transição',
  'post-transition': 'Metais Pós-transição',
  metalloid: 'Semimetais (Metaloides)',
  'reactive-nonmetal': 'Não-metais Reativos',
  halogen: 'Halogênios',
  'noble-gas': 'Gases Nobres',
  lanthanide: 'Lantanídeos',
  actinide: 'Actinídeos',
};

export const CATEGORY_COLORS: Record<ElementCategory, string> = {
  alkali: '#f87171',          // Vermelho suave
  'alkaline-earth': '#fb923c', // Laranja
  transition: '#fbbf24',      // Âmbar
  'post-transition': '#34d399',// Esmeralda claro
  metalloid: '#2dd4bf',       // Ciano esmeralda
  'reactive-nonmetal': '#60a5fa', // Azul
  halogen: '#a78bfa',         // Roxo claro
  'noble-gas': '#c084fc',     // Roxo fúcsia
  lanthanide: '#f472b6',      // Rosa
  actinide: '#e879f9',        // Magenta
};

export const STATE_LABELS: Record<PhysicalState, string> = {
  solid: 'Sólido',
  liquid: 'Líquido',
  gas: 'Gasoso',
  unknown: 'Desconhecido',
};

export const STATE_COLORS: Record<PhysicalState, string> = {
  solid: '#3b82f6',
  liquid: '#06b6d4',
  gas: '#10b981',
  unknown: '#9ca3af',
};

export const ELEMENTS: ChemicalElement[] = [
  { z: 1, symbol: 'H', name: 'Hidrogênio', mass: 1.008, period: 1, group: 1, category: 'reactive-nonmetal', state: 'gas', electronegativity: 2.20, shells: [1], config: '1s¹', summary: 'Elemento mais abundante no universo e combustível de estrelas.' },
  { z: 2, symbol: 'He', name: 'Hélio', mass: 4.0026, period: 1, group: 18, category: 'noble-gas', state: 'gas', electronegativity: null, shells: [2], config: '1s²', summary: 'Gás nobre inerte, mais leve que o ar depois do hidrogênio.' },
  { z: 3, symbol: 'Li', name: 'Lítio', mass: 6.94, period: 2, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.98, shells: [2, 1], config: '[He] 2s¹', summary: 'Metal alcalino mais leve, amplamente usado em baterias recarregáveis.' },
  { z: 4, symbol: 'Be', name: 'Berílio', mass: 9.0122, period: 2, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 1.57, shells: [2, 2], config: '[He] 2s²', summary: 'Metal leve e rígido, componente de ligas para tecnologia aeroespacial e esmeraldas.' },
  { z: 5, symbol: 'B', name: 'Boro', mass: 10.81, period: 2, group: 13, category: 'metalloid', state: 'solid', electronegativity: 2.04, shells: [2, 3], config: '[He] 2s² 2p¹', summary: 'Semimetal usado em vidros borossilicato (Pyrex) e cerâmicas ultra-resistentes.' },
  { z: 6, symbol: 'C', name: 'Carbono', mass: 12.011, period: 2, group: 14, category: 'reactive-nonmetal', state: 'solid', electronegativity: 2.55, shells: [2, 4], config: '[He] 2s² 2p²', summary: 'A base da química orgânica e da vida, forma grafite, diamante e nanotubos.' },
  { z: 7, symbol: 'N', name: 'Nitrogênio', mass: 14.007, period: 2, group: 15, category: 'reactive-nonmetal', state: 'gas', electronegativity: 3.04, shells: [2, 5], config: '[He] 2s² 2p³', summary: 'Constitui 78% da atmosfera terrestre, essencial em proteínas e DNA.' },
  { z: 8, symbol: 'O', name: 'Oxigênio', mass: 15.999, period: 2, group: 16, category: 'reactive-nonmetal', state: 'gas', electronegativity: 3.44, shells: [2, 6], config: '[He] 2s² 2p⁴', summary: 'Vital para respiração celular e combustão, elemento mais abundante na crosta terrestre.' },
  { z: 9, symbol: 'F', name: 'Flúor', mass: 18.998, period: 2, group: 17, category: 'halogen', state: 'gas', electronegativity: 3.98, shells: [2, 7], config: '[He] 2s² 2p⁵', summary: 'Elemento mais eletronegativo e reativo da tabela periódica.' },
  { z: 10, symbol: 'Ne', name: 'Neônio', mass: 20.180, period: 2, group: 18, category: 'noble-gas', state: 'gas', electronegativity: null, shells: [2, 8], config: '[He] 2s² 2p⁶', summary: 'Gás nobre brilhante vermelho-alaranjado em lâmpadas de descarga.' },
  { z: 11, symbol: 'Na', name: 'Sódio', mass: 22.990, period: 3, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.93, shells: [2, 8, 1], config: '[Ne] 3s¹', summary: 'Metal alcalino macio e reativo com água, compõe o sal de cozinha (NaCl).' },
  { z: 12, symbol: 'Mg', name: 'Magnésio', mass: 24.305, period: 3, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 1.31, shells: [2, 8, 2], config: '[Ne] 3s²', summary: 'Metal estrutural leve, queima com chama branca viva, centro da clorofila.' },
  { z: 13, symbol: 'Al', name: 'Alumínio', mass: 26.982, period: 3, group: 13, category: 'post-transition', state: 'solid', electronegativity: 1.61, shells: [2, 8, 3], config: '[Ne] 3s² 3p¹', summary: 'Metal abundante, leve, resistente à corrosão e altamente reciclável.' },
  { z: 14, symbol: 'Si', name: 'Silício', mass: 28.085, period: 3, group: 14, category: 'metalloid', state: 'solid', electronegativity: 1.90, shells: [2, 8, 4], config: '[Ne] 3s² 3p²', summary: 'Semicondutor base da computação e eletrônica moderna, abundante na areia.' },
  { z: 15, symbol: 'P', name: 'Fósforo', mass: 30.974, period: 3, group: 15, category: 'reactive-nonmetal', state: 'solid', electronegativity: 2.19, shells: [2, 8, 5], config: '[Ne] 3s² 3p³', summary: 'Essencial para DNA, ATP celular e fertilizantes agrícolas.' },
  { z: 16, symbol: 'S', name: 'Enxofre', mass: 32.06, period: 3, group: 16, category: 'reactive-nonmetal', state: 'solid', electronegativity: 2.58, shells: [2, 8, 6], config: '[Ne] 3s² 3p⁴', summary: 'Não-metal amarelo brilhante, matéria-prima para o ácido sulfúrico (H₂SO₄).' },
  { z: 17, symbol: 'Cl', name: 'Cloro', mass: 35.45, period: 3, group: 17, category: 'halogen', state: 'gas', electronegativity: 3.16, shells: [2, 8, 7], config: '[Ne] 3s² 3p⁵', summary: 'Gás verde-amarelado purificador de água e componente de plásticos como PVC.' },
  { z: 18, symbol: 'Ar', name: 'Argônio', mass: 39.948, period: 3, group: 18, category: 'noble-gas', state: 'gas', electronegativity: null, shells: [2, 8, 8], config: '[Ne] 3s² 3p⁶', summary: 'Gás nobre comum na atmosfera (cerca de 1%), usado como atmosfera inerte em solda.' },
  { z: 19, symbol: 'K', name: 'Potássio', mass: 39.098, period: 4, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.82, shells: [2, 8, 8, 1], config: '[Ar] 4s¹', summary: 'Metal alcalino essencial na transmissão nervosa e adubos NPK.' },
  { z: 20, symbol: 'Ca', name: 'Cálcio', mass: 40.078, period: 4, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 1.00, shells: [2, 8, 8, 2], config: '[Ar] 4s²', summary: 'Fundamental para ossos, conchas marinhas, cimento e calcário (CaCO₃).' },
  { z: 21, symbol: 'Sc', name: 'Escândio', mass: 44.956, period: 4, group: 3, category: 'transition', state: 'solid', electronegativity: 1.36, shells: [2, 8, 9, 2], config: '[Ar] 3d¹ 4s²', summary: 'Metal de transição usado em ligas de alumínio para quadros aeroespaciais e esportivos.' },
  { z: 22, symbol: 'Ti', name: 'Titânio', mass: 47.867, period: 4, group: 4, category: 'transition', state: 'solid', electronegativity: 1.54, shells: [2, 8, 10, 2], config: '[Ar] 3d² 4s²', summary: 'Metal biocompatível ultrarresistente e leve para implantes médicos e aeronaves.' },
  { z: 23, symbol: 'V', name: 'Vanádio', mass: 50.942, period: 4, group: 5, category: 'transition', state: 'solid', electronegativity: 1.63, shells: [2, 8, 11, 2], config: '[Ar] 3d³ 4s²', summary: 'Adicionado ao aço para produzir ferramentas e molas de alta resistência mecânica.' },
  { z: 24, symbol: 'Cr', name: 'Cromo', mass: 51.996, period: 4, group: 6, category: 'transition', state: 'solid', electronegativity: 1.66, shells: [2, 8, 13, 1], config: '[Ar] 3d⁵ 4s¹', summary: 'Responsável pelo brilho do aço inoxidável e cor de rubis e esmeraldas.' },
  { z: 25, symbol: 'Mn', name: 'Manganês', mass: 54.938, period: 4, group: 7, category: 'transition', state: 'solid', electronegativity: 1.55, shells: [2, 8, 13, 2], config: '[Ar] 3d⁵ 4s²', summary: 'Indispensável na siderurgia do aço e oxidante forte como permanganato (KMnO₄).' },
  { z: 26, symbol: 'Fe', name: 'Ferro', mass: 55.845, period: 4, group: 8, category: 'transition', state: 'solid', electronegativity: 1.83, shells: [2, 8, 14, 2], config: '[Ar] 3d⁶ 4s²', summary: 'Pilar da civilização humana, forma o aço e transporta oxigênio na hemoglobina.' },
  { z: 27, symbol: 'Co', name: 'Cobalto', mass: 58.933, period: 4, group: 9, category: 'transition', state: 'solid', electronegativity: 1.88, shells: [2, 8, 15, 2], config: '[Ar] 3d⁷ 4s²', summary: 'Pigmento azul cobalto histórico, ímãs potentes e baterias de lítio-íon.' },
  { z: 28, symbol: 'Ni', name: 'Níquel', mass: 58.693, period: 4, group: 10, category: 'transition', state: 'solid', electronegativity: 1.91, shells: [2, 8, 16, 2], config: '[Ar] 3d⁸ 4s²', summary: 'Metal resistente à oxidação, usado em moedas, aços especiais e catalisadores.' },
  { z: 29, symbol: 'Cu', name: 'Cobre', mass: 63.546, period: 4, group: 11, category: 'transition', state: 'solid', electronegativity: 1.90, shells: [2, 8, 18, 1], config: '[Ar] 3d¹⁰ 4s¹', summary: 'Excelente condutor elétrico e térmico, base do bronze e latão.' },
  { z: 30, symbol: 'Zn', name: 'Zinco', mass: 65.38, period: 4, group: 12, category: 'transition', state: 'solid', electronegativity: 1.65, shells: [2, 8, 18, 2], config: '[Ar] 3d¹⁰ 4s²', summary: 'Galvanização anticorrosiva do ferro e componente da pilha de Daniell.' },
  { z: 31, symbol: 'Ga', name: 'Gálio', mass: 69.723, period: 4, group: 13, category: 'post-transition', state: 'solid', electronegativity: 1.81, shells: [2, 8, 18, 3], config: '[Ar] 3d¹⁰ 4s² 4p¹', summary: 'Funde na palma da mão (29,7°C), base de semicondutores optoeletrônicos (GaAs).' },
  { z: 32, symbol: 'Ge', name: 'Germânio', mass: 72.63, period: 4, group: 14, category: 'metalloid', state: 'solid', electronegativity: 2.01, shells: [2, 8, 18, 4], config: '[Ar] 3d¹⁰ 4s² 4p²', summary: 'Primeiro elemento usado para construir transistores e em fibras ópticas.' },
  { z: 33, symbol: 'As', name: 'Arsênio', mass: 74.922, period: 4, group: 15, category: 'metalloid', state: 'solid', electronegativity: 2.18, shells: [2, 8, 18, 5], config: '[Ar] 3d¹⁰ 4s² 4p³', summary: 'Famoso veneno histórico, mas também dopante em chips semicondutores.' },
  { z: 34, symbol: 'Se', name: 'Selênio', mass: 78.971, period: 4, group: 16, category: 'reactive-nonmetal', state: 'solid', electronegativity: 2.55, shells: [2, 8, 18, 6], config: '[Ar] 3d¹⁰ 4s² 4p⁴', summary: 'Fotocondutor usado em fotocopiadoras xerográficas e suplementos antioxidantes.' },
  { z: 35, symbol: 'Br', name: 'Bromo', mass: 79.904, period: 4, group: 17, category: 'halogen', state: 'liquid', electronegativity: 2.96, shells: [2, 8, 18, 7], config: '[Ar] 3d¹⁰ 4s² 4p⁵', summary: 'Único não-metal líquido a temperatura ambiente, líquido marrom-avermelhado denso.' },
  { z: 36, symbol: 'Kr', name: 'Criptônio', mass: 83.798, period: 4, group: 18, category: 'noble-gas', state: 'gas', electronegativity: 3.00, shells: [2, 8, 18, 8], config: '[Ar] 3d¹⁰ 4s² 4p⁶', summary: 'Gás nobre usado em flashes fotográficos e iluminação de pistas de pouso.' },
  { z: 37, symbol: 'Rb', name: 'Rubídio', mass: 85.468, period: 5, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.82, shells: [2, 8, 18, 8, 1], config: '[Kr] 5s¹', summary: 'Metal alcalino muito reativo que queima com chama violeta; usado em relógios atômicos.' },
  { z: 38, symbol: 'Sr', name: 'Estrôncio', mass: 87.62, period: 5, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 0.95, shells: [2, 8, 18, 8, 2], config: '[Kr] 5s²', summary: 'Produz a cor vermelha brilhante e vívida em fogos de artifício.' },
  { z: 39, symbol: 'Y', name: 'Ítrio', mass: 88.906, period: 5, group: 3, category: 'transition', state: 'solid', electronegativity: 1.22, shells: [2, 8, 18, 9, 2], config: '[Kr] 4d¹ 5s²', summary: 'Usado em supercondutores de alta temperatura (YBCO) e lasers YAG.' },
  { z: 40, symbol: 'Zr', name: 'Zircônio', mass: 91.224, period: 5, group: 4, category: 'transition', state: 'solid', electronegativity: 1.33, shells: [2, 8, 18, 10, 2], config: '[Kr] 4d² 5s²', summary: 'Revestimento de combustível nuclear por não absorver nêutrons; zircônia cúbica imita diamante.' },
  { z: 41, symbol: 'Nb', name: 'Nióbio', mass: 92.906, period: 5, group: 5, category: 'transition', state: 'solid', electronegativity: 1.6, shells: [2, 8, 18, 12, 1], config: '[Kr] 4d⁴ 5s¹', summary: 'O Brasil detém mais de 90% das reservas mundiais; melhora a tenacidade de aços de ponta.' },
  { z: 42, symbol: 'Mo', name: 'Molibdênio', mass: 95.95, period: 5, group: 6, category: 'transition', state: 'solid', electronegativity: 2.16, shells: [2, 8, 18, 13, 1], config: '[Kr] 4d⁵ 5s¹', summary: 'Ponto de fusão altíssimo, lubrificante seco (MoS₂) e cofator de enzimas biológicas.' },
  { z: 43, symbol: 'Tc', name: 'Tecnécio', mass: 98, period: 5, group: 7, category: 'transition', state: 'solid', electronegativity: 1.9, shells: [2, 8, 18, 13, 2], config: '[Kr] 4d⁵ 5s²', summary: 'Primeiro elemento sintético produzido artificialmente, amplamente usado em radiomedicina (Tc-99m).' },
  { z: 44, symbol: 'Ru', name: 'Rutênio', mass: 101.07, period: 5, group: 8, category: 'transition', state: 'solid', electronegativity: 2.2, shells: [2, 8, 18, 15, 1], config: '[Kr] 4d⁷ 5s¹', summary: 'Metal do grupo da platina, excelente catalisador de química fina e contatos elétricos.' },
  { z: 45, symbol: 'Rh', name: 'Ródio', mass: 102.91, period: 5, group: 9, category: 'transition', state: 'solid', electronegativity: 2.28, shells: [2, 8, 18, 16, 1], config: '[Kr] 4d⁸ 5s¹', summary: 'Um dos metais preciosos mais valiosos, catalisador de redução de poluentes automotivos.' },
  { z: 46, symbol: 'Pd', name: 'Paládio', mass: 106.42, period: 5, group: 10, category: 'transition', state: 'solid', electronegativity: 2.20, shells: [2, 8, 18, 18], config: '[Kr] 4d¹⁰', summary: 'Absorve até 900 vezes o seu volume em gás hidrogênio; catalisador em síntese orgânica.' },
  { z: 47, symbol: 'Ag', name: 'Prata', mass: 107.87, period: 5, group: 11, category: 'transition', state: 'solid', electronegativity: 1.93, shells: [2, 8, 18, 18, 1], config: '[Kr] 4d¹⁰ 5s¹', summary: 'Maior condutividade elétrica e térmica de todos os metais, além de poderosa ação antibacteriana.' },
  { z: 48, symbol: 'Cd', name: 'Cádmio', mass: 112.41, period: 5, group: 12, category: 'transition', state: 'solid', electronegativity: 1.69, shells: [2, 8, 18, 18, 2], config: '[Kr] 4d¹⁰ 5s²', summary: 'Metal tóxico usado antigamente em baterias Ni-Cd e em barras de controle nuclear.' },
  { z: 49, symbol: 'In', name: 'Índio', mass: 114.82, period: 5, group: 13, category: 'post-transition', state: 'solid', electronegativity: 1.78, shells: [2, 8, 18, 18, 3], config: '[Kr] 4d¹⁰ 5s² 5p¹', summary: 'Metal maleável que emite um estalido ao ser dobrado; óxido de índio-estanho (ITO) faz telas sensíveis ao toque.' },
  { z: 50, symbol: 'Sn', name: 'Estanho', mass: 118.71, period: 5, group: 14, category: 'post-transition', state: 'solid', electronegativity: 1.96, shells: [2, 8, 18, 18, 4], config: '[Kr] 4d¹⁰ 5s² 5p²', summary: 'Conhecido desde a antiguidade no bronze; usado em soldas elétricas e folhas de flandres.' },
  { z: 51, symbol: 'Sb', name: 'Antimônio', mass: 121.76, period: 5, group: 15, category: 'metalloid', state: 'solid', electronegativity: 2.05, shells: [2, 8, 18, 18, 5], config: '[Kr] 4d¹⁰ 5s² 5p³', summary: 'Semimetal usado como retardante de chamas e endurecedor de ligas de chumbo.' },
  { z: 52, symbol: 'Te', name: 'Telúrio', mass: 127.60, period: 5, group: 16, category: 'metalloid', state: 'solid', electronegativity: 2.1, shells: [2, 8, 18, 18, 6], config: '[Kr] 4d¹⁰ 5s² 5p⁴', summary: 'Raro na Terra, usado em painéis solares de filme fino de CdTe e dispositivos termoelétricos.' },
  { z: 53, symbol: 'I', name: 'Iodo', mass: 126.90, period: 5, group: 17, category: 'halogen', state: 'solid', electronegativity: 2.66, shells: [2, 8, 18, 18, 7], config: '[Kr] 4d¹⁰ 5s² 5p⁵', summary: 'Sólido escuro que sublima em vapor violeta brilhante; essencial na tireoide e adicionado ao sal.' },
  { z: 54, symbol: 'Xe', name: 'Xenônio', mass: 131.29, period: 5, group: 18, category: 'noble-gas', state: 'gas', electronegativity: 2.6, shells: [2, 8, 18, 18, 8], config: '[Kr] 4d¹⁰ 5s² 5p⁶', summary: 'Gás nobre denso usado em propulsores iônicos espaciais e faróis de alta intensidade.' },
  { z: 55, symbol: 'Cs', name: 'Césio', mass: 132.91, period: 6, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.79, shells: [2, 8, 18, 18, 8, 1], config: '[Xe] 6s¹', summary: 'Metal alcalino dourado e extremamente reativo; a oscilação do Cs-133 define o segundo no SI.' },
  { z: 56, symbol: 'Ba', name: 'Bário', mass: 137.33, period: 6, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 0.89, shells: [2, 8, 18, 18, 8, 2], config: '[Xe] 6s²', summary: 'Sulfato de bário é contraste radiológico gastrointestinal; confere cor verde aos fogos.' },
  { z: 57, symbol: 'La', name: 'Lantânio', mass: 138.91, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.10, shells: [2, 8, 18, 18, 9, 2], config: '[Xe] 5d¹ 6s²', summary: 'Primeiro dos lantanídeos, usado em lentes ópticas especiais de alto índice de refração.' },
  { z: 58, symbol: 'Ce', name: 'Cério', mass: 140.12, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.12, shells: [2, 8, 18, 19, 9, 2], config: '[Xe] 4f¹ 5d¹ 6s²', summary: 'Mais abundante das terras raras, produz faíscas em pedras de isqueiro e catalisadores automotivos.' },
  { z: 59, symbol: 'Pr', name: 'Praseodímio', mass: 140.91, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.13, shells: [2, 8, 18, 21, 8, 2], config: '[Xe] 4f³ 6s²', summary: 'Confere cor amarela/verde ao vidro de soldadores para filtrar luz de sódio.' },
  { z: 60, symbol: 'Nd', name: 'Neodímio', mass: 144.24, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.14, shells: [2, 8, 18, 22, 8, 2], config: '[Xe] 4f⁴ 6s²', summary: 'Forma os ímãs permanentes mais potentes do mundo (NdFeB), vitais em motores elétricos e turbinas eólicas.' },
  { z: 61, symbol: 'Pm', name: 'Promécio', mass: 145, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.13, shells: [2, 8, 18, 23, 8, 2], config: '[Xe] 4f⁵ 6s²', summary: 'Único lantanídeo sem isótopos estáveis; usado em baterias atômicas de longa duração.' },
  { z: 62, symbol: 'Sm', name: 'Samário', mass: 150.36, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.17, shells: [2, 8, 18, 24, 8, 2], config: '[Xe] 4f⁶ 6s²', summary: 'Ímãs resistentes a altas temperaturas (SmCo) e absorvedor de nêutrons em reatores.' },
  { z: 63, symbol: 'Eu', name: 'Európio', mass: 151.96, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.2, shells: [2, 8, 18, 25, 8, 2], config: '[Xe] 4f⁷ 6s²', summary: 'Fosforescente vermelho em telas de TV e recurso antifalsificação em notas de Euro.' },
  { z: 64, symbol: 'Gd', name: 'Gadolínio', mass: 157.25, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.20, shells: [2, 8, 18, 25, 9, 2], config: '[Xe] 4f⁷ 5d¹ 6s²', summary: 'Paramagnético, principal agente de contraste em exames de ressonância magnética (RM).' },
  { z: 65, symbol: 'Tb', name: 'Térbio', mass: 158.93, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.2, shells: [2, 8, 18, 27, 8, 2], config: '[Xe] 4f⁹ 6s²', summary: 'Fósforo verde em iluminação e componente da liga magnetoestritiva Terfenol-D.' },
  { z: 66, symbol: 'Dy', name: 'Disprósio', mass: 162.50, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.22, shells: [2, 8, 18, 28, 8, 2], config: '[Xe] 4f¹⁰ 6s²', summary: 'Adicionado a superímãs para mantê-los magnéticos mesmo a altas temperaturas em carros elétricos.' },
  { z: 67, symbol: 'Ho', name: 'Hólmio', mass: 164.93, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.23, shells: [2, 8, 18, 29, 8, 2], config: '[Xe] 4f¹¹ 6s²', summary: 'Maior momento magnético natural; lasers cirúrgicos de hólmio fragmentam cálculos renais.' },
  { z: 68, symbol: 'Er', name: 'Érbio', mass: 167.26, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.24, shells: [2, 8, 18, 30, 8, 2], config: '[Xe] 4f¹² 6s²', summary: 'Amplificador óptico em fibras de telecomunicação transoceânicas e vidros rosa.' },
  { z: 69, symbol: 'Tm', name: 'Túlio', mass: 168.93, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.25, shells: [2, 8, 18, 31, 8, 2], config: '[Xe] 4f¹³ 6s²', summary: 'Lantanídeo mais raro da crosta; usado em fontes portáteis de raios-X e lasers médicos.' },
  { z: 70, symbol: 'Yb', name: 'Itérbio', mass: 173.05, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.1, shells: [2, 8, 18, 32, 8, 2], config: '[Xe] 4f¹⁴ 6s²', summary: 'Utilizado em relógios atômicos ópticos de precisão quântica ultra-alta.' },
  { z: 71, symbol: 'Lu', name: 'Lutécio', mass: 174.97, period: 6, group: 3, category: 'lanthanide', state: 'solid', electronegativity: 1.27, shells: [2, 8, 18, 32, 9, 2], config: '[Xe] 4f¹⁴ 5d¹ 6s²', summary: 'Mais pesado e denso dos lantanídeos; radioisótopo Lu-177 é usado no tratamento de tumores.' },
  { z: 72, symbol: 'Hf', name: 'Háfnio', mass: 178.49, period: 6, group: 4, category: 'transition', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 10, 2], config: '[Xe] 4f¹⁴ 5d² 6s²', summary: 'Isolante dielétrico de alta constante dielétrica (high-k) nos processadores de computador.' },
  { z: 73, symbol: 'Ta', name: 'Tântalo', mass: 180.95, period: 6, group: 5, category: 'transition', state: 'solid', electronegativity: 1.5, shells: [2, 8, 18, 32, 11, 2], config: '[Xe] 4f¹⁴ 5d³ 6s²', summary: 'Capacitores minúsculos de tântalo em smartphones e implantes cirúrgicos inertes.' },
  { z: 74, symbol: 'W', name: 'Tungstênio', mass: 183.84, period: 6, group: 6, category: 'transition', state: 'solid', electronegativity: 2.36, shells: [2, 8, 18, 32, 12, 2], config: '[Xe] 4f¹⁴ 5d⁴ 6s²', summary: 'Maior ponto de fusão de todos os metais (3422°C); filamentos de lâmpadas incandescentes históricas.' },
  { z: 75, symbol: 'Re', name: 'Rênio', mass: 186.21, period: 6, group: 7, category: 'transition', state: 'solid', electronegativity: 1.9, shells: [2, 8, 18, 32, 13, 2], config: '[Xe] 4f¹⁴ 5d⁵ 6s²', summary: 'Superligas para turbinas de jatos que suportam calor extremo na aviação militar e civil.' },
  { z: 76, symbol: 'Os', name: 'Ósmio', mass: 190.23, period: 6, group: 8, category: 'transition', state: 'solid', electronegativity: 2.2, shells: [2, 8, 18, 32, 14, 2], config: '[Xe] 4f¹⁴ 5d⁶ 6s²', summary: 'Elemento natural mais denso que existe (22,59 g/cm³); pontas de canetas-tinteiro.' },
  { z: 77, symbol: 'Ir', name: 'Irídio', mass: 192.22, period: 6, group: 9, category: 'transition', state: 'solid', electronegativity: 2.20, shells: [2, 8, 18, 32, 15, 2], config: '[Xe] 4f¹⁴ 5d⁷ 6s²', summary: 'Metal mais resistente à corrosão; camada de irídio na crosta marca impacto do asteroide que extinguiu os dinossauros.' },
  { z: 78, symbol: 'Pt', name: 'Platina', mass: 195.08, period: 6, group: 10, category: 'transition', state: 'solid', electronegativity: 2.28, shells: [2, 8, 18, 32, 17, 1], config: '[Xe] 4f¹⁴ 5d⁹ 6s¹', summary: 'Metal nobre precioso, conversor catalítico automotivo e quimioterápico (cisplatina).' },
  { z: 79, symbol: 'Au', name: 'Ouro', mass: 196.97, period: 6, group: 11, category: 'transition', state: 'solid', electronegativity: 2.54, shells: [2, 8, 18, 32, 18, 1], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', summary: 'Metal mais maleável e dúctil; símbolo milenar de riqueza, joias e contatos eletrônicos imutáveis.' },
  { z: 80, symbol: 'Hg', name: 'Mercúrio', mass: 200.59, period: 6, group: 12, category: 'transition', state: 'liquid', electronegativity: 2.00, shells: [2, 8, 18, 32, 18, 2], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s²', summary: 'Único metal líquido a temperatura ambiente; termômetros clássicos e amálgamas.' },
  { z: 81, symbol: 'Tl', name: 'Tálio', mass: 204.38, period: 6, group: 13, category: 'post-transition', state: 'solid', electronegativity: 1.62, shells: [2, 8, 18, 32, 18, 3], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', summary: 'Metal pesado tóxico historicamente apelidado de "o veneno do envenenador".' },
  { z: 82, symbol: 'Pb', name: 'Chumbo', mass: 207.2, period: 6, group: 14, category: 'post-transition', state: 'solid', electronegativity: 2.33, shells: [2, 8, 18, 32, 18, 4], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', summary: 'Metal macio e denso, blindagem contra radiação ionizante e baterias automotivas de chumbo-ácido.' },
  { z: 83, symbol: 'Bi', name: 'Bismuto', mass: 208.98, period: 6, group: 15, category: 'post-transition', state: 'solid', electronegativity: 2.02, shells: [2, 8, 18, 32, 18, 5], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', summary: 'Cristais escalonados com iridescência de arco-íris; ingrediente do pepto-bismol.' },
  { z: 84, symbol: 'Po', name: 'Polônio', mass: 209, period: 6, group: 16, category: 'post-transition', state: 'solid', electronegativity: 2.0, shells: [2, 8, 18, 32, 18, 6], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', summary: 'Descoberto por Marie e Pierre Curie em homenagem à Polônia; altamente radioativo emissor alfa.' },
  { z: 85, symbol: 'At', name: 'Ástato', mass: 210, period: 6, group: 17, category: 'halogen', state: 'solid', electronegativity: 2.2, shells: [2, 8, 18, 32, 18, 7], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', summary: 'Elemento natural mais raro na crosta terrestre (menos de 30 gramas no planeta todo ao mesmo tempo).' },
  { z: 86, symbol: 'Rn', name: 'Radônio', mass: 222, period: 6, group: 18, category: 'noble-gas', state: 'gas', electronegativity: null, shells: [2, 8, 18, 32, 18, 8], config: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', summary: 'Gás nobre radioativo invisível proveniente do decaimento do rádio e urânio no solo.' },
  { z: 87, symbol: 'Fr', name: 'Frâncio', mass: 223, period: 7, group: 1, category: 'alkali', state: 'solid', electronegativity: 0.7, shells: [2, 8, 18, 32, 18, 8, 1], config: '[Rn] 7s¹', summary: 'Metal alcalino mais pesado e instável; menor eletronegatividade de toda a tabela periódica.' },
  { z: 88, symbol: 'Ra', name: 'Rádio', mass: 226, period: 7, group: 2, category: 'alkaline-earth', state: 'solid', electronegativity: 0.9, shells: [2, 8, 18, 32, 18, 8, 2], config: '[Rn] 7s²', summary: 'Famoso elemento radioativo isolado pelos Curie, brilhava verde em tintas antigas.' },
  { z: 89, symbol: 'Ac', name: 'Actínio', mass: 227, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.1, shells: [2, 8, 18, 32, 18, 9, 2], config: '[Rn] 6d¹ 7s²', summary: 'Emite brilho azul fantasmagórico pela intensa ionização do ar ao seu redor.' },
  { z: 90, symbol: 'Th', name: 'Tório', mass: 232.04, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 18, 10, 2], config: '[Rn] 6d² 7s²', summary: 'Combustível nuclear alternativo muito promissor e mais seguro que o urânio em reatores de sais fundidos.' },
  { z: 91, symbol: 'Pa', name: 'Protactínio', mass: 231.04, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.5, shells: [2, 8, 18, 32, 20, 9, 2], config: '[Rn] 5f² 6d¹ 7s²', summary: 'Metal radioativo raro formado na cadeia de desintegração do urânio-235.' },
  { z: 92, symbol: 'U', name: 'Urânio', mass: 238.03, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.38, shells: [2, 8, 18, 32, 21, 9, 2], config: '[Rn] 5f³ 6d¹ 7s²', summary: 'Combustível primário de usinas nucleares por fissão em cadeia (isótopo U-235).' },
  { z: 93, symbol: 'Np', name: 'Netúnio', mass: 237, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.36, shells: [2, 8, 18, 32, 22, 9, 2], config: '[Rn] 5f⁴ 6d¹ 7s²', summary: 'Primeiro elemento transurânico sintético sintetizado, batizado em homenagem a Netuno.' },
  { z: 94, symbol: 'Pu', name: 'Plutônio', mass: 244, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.28, shells: [2, 8, 18, 32, 24, 8, 2], config: '[Rn] 5f⁶ 7s²', summary: 'Elemento físsil usado em ogivas nucleares e geradores termoelétricos (RTG) de sondas espaciais.' },
  { z: 95, symbol: 'Am', name: 'Amerício', mass: 243, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 25, 8, 2], config: '[Rn] 5f⁷ 7s²', summary: 'Fonte de radiação de ionização presente em detectores de fumaça domésticos comuns.' },
  { z: 96, symbol: 'Cm', name: 'Cúrio', mass: 247, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 25, 9, 2], config: '[Rn] 5f⁷ 6d¹ 7s²', summary: 'Batizado em honra a Marie e Pierre Curie, potente fonte de calor radioativo para exploração espacial.' },
  { z: 97, symbol: 'Bk', name: 'Berquélio', mass: 247, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 27, 8, 2], config: '[Rn] 5f⁹ 7s²', summary: 'Sintetizado na Universidade da Califórnia em Berkeley, usado na criação de elementos superpesados.' },
  { z: 98, symbol: 'Cf', name: 'Califórnio', mass: 251, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 28, 8, 2], config: '[Rn] 5f¹⁰ 7s²', summary: 'Emissor potente de nêutrons, usado para iniciar reatores nucleares e detecção de minérios.' },
  { z: 99, symbol: 'Es', name: 'Einstênio', mass: 252, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 29, 8, 2], config: '[Rn] 5f¹¹ 7s²', summary: 'Descoberto nos resíduos do primeiro teste de bomba de hidrogênio (Ivy Mike) em 1952.' },
  { z: 100, symbol: 'Fm', name: 'Férmio', mass: 257, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 30, 8, 2], config: '[Rn] 5f¹² 7s²', summary: 'Elemento mais pesado que pode ser produzido por bombardeamento de nêutrons; batizado em honra a Enrico Fermi.' },
  { z: 101, symbol: 'Md', name: 'Mendelévio', mass: 258, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 31, 8, 2], config: '[Rn] 5f¹³ 7s²', summary: 'Batizado em homenagem a Dmitri Mendeleev, o pai da tabela periódica moderna.' },
  { z: 102, symbol: 'No', name: 'Nobélio', mass: 259, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 32, 8, 2], config: '[Rn] 5f¹⁴ 7s²', summary: 'Nomeado em homenagem a Alfred Nobel, inventor da dinamite e instituidor dos Prêmios Nobel.' },
  { z: 103, symbol: 'Lr', name: 'Laurêncio', mass: 266, period: 7, group: 3, category: 'actinide', state: 'solid', electronegativity: 1.3, shells: [2, 8, 18, 32, 32, 8, 3], config: '[Rn] 5f¹⁴ 7s² 7p¹', summary: 'Último dos actinídeos, nomeado em honra a Ernest Lawrence, inventor do acelerador cíclotron.' },
  { z: 104, symbol: 'Rf', name: 'Rutherfórdio', mass: 267, period: 7, group: 4, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 10, 2], config: '[Rn] 5f¹⁴ 6d² 7s²', summary: 'Primeiro elemento transactinídeo superpesado sintetizado em aceleradores de partículas.' },
  { z: 105, symbol: 'Db', name: 'Dúbnio', mass: 268, period: 7, group: 5, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 11, 2], config: '[Rn] 5f¹⁴ 6d³ 7s²', summary: 'Nomeado em homenagem ao centro de pesquisa nuclear de Dubna na Rússia.' },
  { z: 106, symbol: 'Sg', name: 'Seabórgio', mass: 269, period: 7, group: 6, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 12, 2], config: '[Rn] 5f¹⁴ 6d⁴ 7s²', summary: 'Primeiro elemento batizado em homenagem a uma pessoa viva (Glenn T. Seaborg).' },
  { z: 107, symbol: 'Bh', name: 'Bóhrio', mass: 270, period: 7, group: 7, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 13, 2], config: '[Rn] 5f¹⁴ 6d⁵ 7s²', summary: 'Nomeado em homenagem ao físico dinamarquês Niels Bohr pelo modelo quântico atômico.' },
  { z: 108, symbol: 'Hs', name: 'Hássio', mass: 269, period: 7, group: 8, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 14, 2], config: '[Rn] 5f¹⁴ 6d⁶ 7s²', summary: 'Nomeado em homenagem ao estado alemão de Hesse (Hassia em latim).' },
  { z: 109, symbol: 'Mt', name: 'Meitnério', mass: 278, period: 7, group: 9, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 15, 2], config: '[Rn] 5f¹⁴ 6d⁷ 7s²', summary: 'Nomeado em honra a Lise Meitner, física que descobriu a fissão nuclear com Otto Hahn.' },
  { z: 110, symbol: 'Ds', name: 'Darmstádio', mass: 281, period: 7, group: 10, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 16, 2], config: '[Rn] 5f¹⁴ 6d⁸ 7s²', summary: 'Sintetizado no laboratório GSI em Darmstadt, Alemanha.' },
  { z: 111, symbol: 'Rg', name: 'Roentgênio', mass: 282, period: 7, group: 11, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 17, 2], config: '[Rn] 5f¹⁴ 6d⁹ 7s²', summary: 'Nomeado em homenagem a Wilhelm Röntgen, descobridor dos raios X em 1895.' },
  { z: 112, symbol: 'Cn', name: 'Copernício', mass: 285, period: 7, group: 12, category: 'transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 2], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s²', summary: 'Nomeado em honra ao astrônomo Nicolau Copérnico pelo modelo heliocêntrico.' },
  { z: 113, symbol: 'Nh', name: 'Nipônio', mass: 286, period: 7, group: 13, category: 'post-transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 3], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', summary: 'Primeiro elemento descoberto na Ásia, sintetizado no instituto RIKEN no Japão (Nihon).' },
  { z: 114, symbol: 'Fl', name: 'Fleróvio', mass: 289, period: 7, group: 14, category: 'post-transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 4], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', summary: 'Nomeado em honra ao físico nuclear soviético Georgy Flyorov.' },
  { z: 115, symbol: 'Mc', name: 'Moscóvio', mass: 290, period: 7, group: 15, category: 'post-transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 5], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', summary: 'Elemento superpesado sintetizado em Dubna, batizado em homenagem à região de Moscou.' },
  { z: 116, symbol: 'Lv', name: 'Livermório', mass: 293, period: 7, group: 16, category: 'post-transition', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 6], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', summary: 'Nomeado em honra ao Laboratório Nacional Lawrence Livermore na Califórnia.' },
  { z: 117, symbol: 'Ts', name: 'Tenessino', mass: 294, period: 7, group: 17, category: 'halogen', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 7], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', summary: 'Halogênio superpesado sintetizado em colaboração com o Oak Ridge National Lab no Tennessee.' },
  { z: 118, symbol: 'Og', name: 'Oganessônio', mass: 294, period: 7, group: 18, category: 'noble-gas', state: 'unknown', electronegativity: null, shells: [2, 8, 18, 32, 32, 18, 8], config: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', summary: 'Elemento mais pesado da tabela periódica conhecida, batizado em homenagem a Yuri Oganessian.' },
];

export function getElementByZ(z: number): ChemicalElement | undefined {
  return ELEMENTS.find((el) => el.z === z);
}

export function getElementBySymbol(sym: string): ChemicalElement | undefined {
  const s = sym.trim().toLowerCase();
  return ELEMENTS.find((el) => el.symbol.toLowerCase() === s);
}

export function getBlock(el: ChemicalElement): 's' | 'p' | 'd' | 'f' {
  if (el.category === 'lanthanide' || el.category === 'actinide') return 'f';
  if (el.group <= 2 || el.z === 2) return 's';
  if (el.group >= 13) return 'p';
  return 'd';
}

