// Estrutura de categorias e funcoes da escala de sabado da AMENM.
// `id` e a chave usada para guardar o voluntario escalado em cada funcao.
// Os emojis sao usados na geracao do texto para WhatsApp.

export const CATEGORIAS = [
  {
    id: 'apoio',
    nome: 'Apoio & Logística',
    emoji: '🛠️',
    funcoes: [
      { id: 'lanche', nome: 'Lanche', emoji: '🍞' },
      { id: 'limpeza', nome: 'Limpeza', emoji: '🧽' },
    ],
  },
  {
    id: 'liturgia',
    nome: 'Liturgia',
    emoji: '🎶',
    funcoes: [
      { id: 'louvor', nome: 'Louvor', emoji: '🎤' },
      { id: 'ministeracao', nome: 'Ministração', emoji: '📖' },
    ],
  },
  {
    id: 'pequenos-grupos',
    nome: 'Pequenos Grupos',
    emoji: '👨‍👩‍👧‍👦',
    funcoes: [
      { id: 'meninos-11', nome: 'Meninos (até 11 anos)', emoji: '👦' },
      { id: 'meninas-11', nome: 'Meninas (até 11 anos)', emoji: '👧' },
      { id: 'meninos-17', nome: 'Meninos (12-17 anos)', emoji: '🧑' },
      { id: 'meninas-17', nome: 'Meninas (12-17 anos)', emoji: '👩' },
      { id: 'maes', nome: 'Mães', emoji: '🤱' },
      { id: 'jovens-adultos', nome: 'Jovens / Adultos', emoji: '🧑‍🤝‍🧑' },
    ],
  },
  {
    id: 'geral',
    nome: 'Geral',
    emoji: '🎉',
    funcoes: [
      { id: 'brincadeiras', nome: 'Brincadeiras', emoji: '🪀' },
    ],
  },
]

// Lista "achatada" de todas as funcoes, util para gerar o texto do WhatsApp.
export const TODAS_FUNCOES = CATEGORIAS.flatMap((cat) =>
  cat.funcoes.map((f) => ({ ...f, categoriaId: cat.id, categoriaNome: cat.nome })),
)
