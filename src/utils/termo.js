// Texto legal do Termo de Autorizacao e Consentimento.
//
// IMPORTANTE: este texto eh um MODELO base. Para uso oficial, deve ser revisado
// por um advogado e ajustado a realidade juridica da AMENM. Esta nota tambem
// aparece no rodape do PDF gerado.

export const TEXTO_TERMO = [
  'TERMOS DE AUTORIZAÇÃO E CONSENTIMENTO',
  'Associação AMENM — Atividades para menores',
  '',
  '1. AUTORIZAÇÃO DE PARTICIPAÇÃO',
  'Eu, abaixo assinado(a), responsável legal pelo(a) menor identificado(a) neste',
  'documento, autorizo expressamente sua participação nas atividades promovidas',
  'pela Associação AMENM, compreendendo que tais atividades ocorrem em data,',
  'horário e local divulgados pela organização.',
  '',
  '2. CUIDADOS E SAÚDE',
  'Declaro ter informado a AMENM sobre quaisquer condições de saúde, alergias ou',
  'necessidades especiais do(a) menor. Autorizo a administração de primeiros',
  'socorros e, em caso de emergência, o encaminhamento a serviço médico,',
  'arcando eu com as despesas eventualmente geradas.',
  '',
  '3. USO DE IMAGEM',
  'Autorizo, de forma gratuita, o uso de imagens e vozes do(a) menor captadas',
  'durante as atividades, exclusivamente para divulgação interna e fins não',
  'comerciais da Associação AMENM. Esta autorização pode ser revogada a',
  'qualquer tempo, por escrito.',
  '',
  '4. TRATAMENTO DE DADOS (LGPD - Lei 13.709/2018)',
  'Consinto com o tratamento dos dados pessoais aqui fornecidos (nome, data de',
  'nascimento, contato, endereço, informações de saúde) para a finalidade',
  'exclusiva de organização das atividades e proteção do(a) menor. Estou ciente',
  'de que posso solicitar acesso, correção ou exclusão desses dados a qualquer',
  'momento, nos termos da Lei Geral de Proteção de Dados.',
  '',
  '5. RESPONSABILIDADE',
  'Comprometo-me a levar e buscar o(a) menor nos horários estabelecidos,',
  'mantendo atualizados os contatos neste documento.',
  '',
  '6. CIÊNCIA',
  'Declaro ter lido e compreendido todos os termos acima, estando de acordo',
  'com todos os itens.',
]

export const NOTA_REVISAO = (
  'Documento gerado eletronicamente pelo sistema AMENM. ' +
  'Modelo de termo — revisar com assessoria jurídica antes de uso oficial.'
)

// Formata uma data ISO (YYYY-MM-DD) para DD/MM/YYYY (formato brasileiro).
export function formatarDataBR(dataISO = '') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) return ''
  const [a, m, d] = dataISO.split('-')
  return `${d}/${m}/${a}`
}

// Calcula idade (em anos completos) a partir de data ISO.
export function calcularIdade(dataISO = '') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataISO)) return null
  const [a, m, d] = dataISO.split('-').map(Number)
  const nasc = new Date(a, m - 1, d)
  const hoje = new Date()
  let idade = hoje.getFullYear() - nasc.getFullYear()
  const mes = hoje.getMonth() - nasc.getMonth()
  if (mes < 0 || (mes === 0 && hoje.getDate() < nasc.getDate())) idade--
  return idade >= 0 && idade <= 120 ? idade : null
}
