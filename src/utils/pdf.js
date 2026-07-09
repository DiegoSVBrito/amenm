import {
  TEXTO_TERMO,
  NOTA_REVISAO,
  formatarDataBR,
  calcularIdade,
} from './termo'

// Gera e (por padrão) baixa o PDF do Termo de Autorizacao da crianca.
// jsPDF é importado dinamicamente (lazy) para nao inflar o bundle inicial
// (~380KB de html2canvas/dompurify ficam num chunk separado, carregado so
// quando o usuario pede o PDF).
//
// Retorna { ok, nomeArquivo } em caso de sucesso, ou { ok: false, erro }.
export async function gerarPdfTermo(cadastro) {
  if (!cadastro) return { ok: false, erro: 'Cadastro inválido.' }

  try {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    const LARGURA = doc.internal.pageSize.getWidth()
    const MARGEM_ESQ = 50
    const LARGURA_TEXTO = LARGURA - 2 * MARGEM_ESQ
    let y = 60

    // Cabecalho
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.text('FICHA DE CADASTRO E AUTORIZAÇÃO', LARGURA / 2, y, { align: 'center' })
    y += 8
    doc.setDrawColor(245, 189, 10) // amarelo AMENM
    doc.setLineWidth(1.5)
    doc.line(MARGEM_ESQ, y, LARGURA - MARGEM_ESQ, y)
    y += 25

    // Bloco de dados da crianca / responsavel
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('DADOS DO MENOR', MARGEM_ESQ, y)
    y += 16
    doc.setFont('helvetica', 'normal')

    const idade = calcularIdade(cadastro.dataNascimento)
    const linhasDados = [
      ['Nome da criança', cadastro.nomeCrianca || '—'],
      ['Data de nascimento', formatarDataBR(cadastro.dataNascimento) || '—'],
      ['Idade', idade != null ? `${idade} anos` : '—'],
      ['Alergia', cadastro.possuiAlergia === 'sim'
        ? (cadastro.qualAlergia?.trim() || 'Sim (não especificada)')
        : 'Não'],
    ]
    y = desenharTabela(doc, linhasDados, MARGEM_ESQ, y, LARGURA_TEXTO)
    y += 14

    doc.setFont('helvetica', 'bold')
    doc.text('DADOS DO RESPONSÁVEL', MARGEM_ESQ, y)
    y += 16
    doc.setFont('helvetica', 'normal')
    const linhasResp = [
      ['Responsável', cadastro.nomeResponsavel || '—'],
      ['Telefone (WhatsApp)', cadastro.telefone || '—'],
      ['Endereço', cadastro.endereco || '—'],
      ['Contato de emergência', cadastro.contatoEmergencia || '—'],
    ]
    y = desenharTabela(doc, linhasResp, MARGEM_ESQ, y, LARGURA_TEXTO)
    y += 22

    // Termo legal
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('TERMO DE AUTORIZAÇÃO E CONSENTIMENTO', MARGEM_ESQ, y)
    y += 16
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)

    TEXTO_TERMO.forEach((linha) => {
      const linhas = doc.splitTextToSize(linha, LARGURA_TEXTO)
      linhas.forEach((l) => {
        if (y > 760) {
          doc.addPage()
          y = 60
        }
        doc.text(l, MARGEM_ESQ, y)
        y += 13
      })
    })

    // Assinatura
    if (y > 680) {
      doc.addPage()
      y = 60
    }
    y += 40
    doc.setDrawColor(120)
    doc.setLineWidth(0.6)
    doc.line(MARGEM_ESQ, y, MARGEM_ESQ + 250, y)
    y += 14
    doc.setFontSize(10)
    doc.text(
      `${cadastro.nomeResponsavel || 'Responsável'} — Responsável legal`,
      MARGEM_ESQ,
      y,
    )
    y += 14
    doc.text(
      `Data: ${formatarDataBR(new Date().toISOString().slice(0, 10))}`,
      MARGEM_ESQ,
      y,
    )

    // Rodape (nota de revisao juridica)
    const totalPaginas = doc.getNumberOfPages()
    for (let i = 1; i <= totalPaginas; i++) {
      doc.setPage(i)
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(8)
      doc.setTextColor(130)
      doc.text(NOTA_REVISAO, LARGURA / 2, 820, { align: 'center' })
      doc.setTextColor(0)
    }

    const nomeArquivo = montarNomeArquivo(cadastro)
    doc.save(nomeArquivo)
    return { ok: true, nomeArquivo }
  } catch (erro) {
    console.error('Erro ao gerar PDF:', erro)
    return { ok: false, erro: 'Não foi possível gerar o PDF.' }
  }
}

// Desenha um par rotulo/valor em duas colunas. Retorna o novo Y.
function desenharTabela(doc, linhas, x, y, larguraTotal) {
  const xRotulo = x + 4
  const xValor = x + 170
  linhas.forEach(([rotulo, valor], i) => {
    const yLinha = y + i * 16
    if (i % 2 === 0) {
      doc.setFillColor(250, 249, 242)
      doc.rect(x, yLinha - 12, larguraTotal, 16, 'F')
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.text(String(rotulo), xRotulo, yLinha)
    doc.setFont('helvetica', 'normal')
    const valorStr = String(valor ?? '—')
    const cortado = doc.splitTextToSize(valorStr, larguraTotal - 170 - 8)
    doc.text(cortado[0] || '—', xValor, yLinha)
  })
  return y + linhas.length * 16
}

function montarNomeArquivo(cadastro) {
  const nome = (cadastro.nomeCrianca || 'menor')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\d-]/gu, '')
    .slice(0, 40) || 'menor'
  const data = new Date().toISOString().slice(0, 10)
  return `termo-${nome}-${data}.pdf`
}
