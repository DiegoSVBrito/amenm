import { useState } from 'react'
import Botao from '../components/Botao'
import Card from '../components/Card'
import Modal from '../components/Modal'
import FormularioCadastro from '../components/FormularioCadastro'
import ListaCadastros from '../components/ListaCadastros'
import LoginGate from '../components/LoginGate'
import { useCadastros } from '../hooks/useCadastros'
import { useAuth } from '../hooks/useAuth'
import { supabaseConfigurado } from '../lib/supabaseClient'
import { gerarPdfTermo } from '../utils/pdf'

// Exporta cadastros como CSV/JSON (backup).
function baixarArquivo(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function paraCSV(cadastros) {
  const colunas = [
    'nomeCrianca', 'dataNascimento', 'possuiAlergia', 'qualAlergia',
    'nomeResponsavel', 'telefone', 'endereco', 'contatoEmergencia',
  ]
  const esc = (v) => {
    const s = String(v ?? '').replace(/"/g, '""')
    return /[",\n;]/.test(s) ? `"${s}"` : s
  }
  const cabecalho = colunas.join(',')
  const linhas = cadastros.map((c) => colunas.map((col) => esc(c[col])).join(','))
  return [cabecalho, ...linhas].join('\n')
}

export default function Secretaria() {
  const { usuario, carregando: authCarregando, erro: authErro, entrar, sair } = useAuth()
  const { cadastros, carregando, erro, salvar, excluir } = useCadastros()
  const [modoEdicao, setModoEdicao] = useState(null)
  const [resultadoPdf, setResultadoPdf] = useState(null)
  const [gerandoPdf, setGerandoPdf] = useState(false)

  const adicionarOuAtualizar = async (dados) => {
    try {
      await salvar(modoEdicao?.id ? { ...dados, id: modoEdicao.id } : dados)
      setModoEdicao(null)
    } catch {
      /* erro já tratado no hook */
    }
  }

  const gerarPdf = async (cadastro) => {
    setGerandoPdf(true)
    try {
      const res = await gerarPdfTermo(cadastro)
      setResultadoPdf(res)
    } catch (e) {
      console.error(e)
      setResultadoPdf({ ok: false, erro: 'Erro inesperado ao gerar o PDF.' })
    } finally {
      setGerandoPdf(false)
    }
  }

  const exportarCSV = () => baixarArquivo('cadastros-amenm.csv', paraCSV(cadastros), 'text/csv;charset=utf-8')
  const exportarJSON = () =>
    baixarArquivo('cadastros-amenm.json', JSON.stringify(cadastros, null, 2), 'application/json')

  return (
    <LoginGate
      usuario={usuario}
      carregando={authCarregando}
      erro={authErro}
      onEntrar={entrar}
      onSair={sair}
      configurado={supabaseConfigurado}
    >
      <div className="flex flex-col gap-5">
        {/* Cabeçalho */}
        <header className="card-base bg-gradient-to-br from-amenm-50 to-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amenm-800">Secretaria</p>
          <h1 className="mt-0.5 text-xl font-bold text-gray-800 sm:text-2xl">
            Cadastro e Autorização de Menores
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Cadastre as crianças e gere o termo de autorização em PDF.
          </p>
        </header>

        {/* Aviso de privacidade */}
        <div className="rounded-lg border border-amenm-200 bg-amenm-50 p-3 text-xs text-amenm-900">
          <p className="font-semibold">
            {supabaseConfigurado
              ? '🔐 Dados protegidos no banco (acesso restrito à liderança).'
              : '⚠️ Seus dados ficam somente neste dispositivo/navegador.'}
          </p>
          <p className="mt-1">
            {supabaseConfigurado
              ? 'Os cadastros são armazenados com segurança no Supabase, acessíveis apenas por usuários autenticados. Exporte um backup regularmente.'
              : 'Este protótipo armazena localmente. Para uso oficial, evite dispositivos públicos. Exporte um backup regularmente.'}
          </p>
        </div>

        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
            {erro}
          </div>
        )}

        {/* Formulário */}
        {modoEdicao === null ? (
          <Card titulo="Novo cadastro" emoji="➕">
            <FormularioCadastro onSubmit={adicionarOuAtualizar} textoSubmit="Salvar cadastro" />
          </Card>
        ) : (
          <Card titulo={`Editando: ${modoEdicao.nomeCrianca || 'cadastro'}`} emoji="✏️">
            <FormularioCadastro
              inicial={modoEdicao}
              onSubmit={adicionarOuAtualizar}
              onCancel={() => setModoEdicao(null)}
              textoSubmit="Atualizar cadastro"
            />
          </Card>
        )}

        {/* Lista */}
        <Card titulo={`Crianças cadastradas (${cadastros.length})${carregando ? ' — carregando...' : ''}`} emoji="📋">
          <div className="mb-3 flex flex-wrap gap-2">
            <Botao variante="secundario" className="text-xs" onClick={exportarCSV} disabled={cadastros.length === 0}>
              ⬇️ Exportar CSV
            </Botao>
            <Botao variante="secundario" className="text-xs" onClick={exportarJSON} disabled={cadastros.length === 0}>
              ⬇️ Backup JSON
            </Botao>
          </div>
          <ListaCadastros
            cadastros={cadastros}
            onGerarPdf={gerarPdf}
            onEditar={setModoEdicao}
            onExcluir={excluir}
          />
        </Card>

        {gerandoPdf && (
          <p className="text-center text-sm text-gray-500">Gerando PDF...</p>
        )}

        {/* Modal de resultado do PDF */}
        <Modal
          aberto={Boolean(resultadoPdf)}
          aoFechar={() => setResultadoPdf(null)}
          titulo={resultadoPdf?.ok ? 'PDF gerado' : 'Falha ao gerar PDF'}
          largura="sm"
        >
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="text-4xl" aria-hidden="true">{resultadoPdf?.ok ? '✅' : '⚠️'}</span>
            <p className="text-base font-semibold text-gray-800">
              {resultadoPdf?.ok ? 'Documento gerado com sucesso!' : 'Não foi possível gerar o PDF.'}
            </p>
            {resultadoPdf?.ok && resultadoPdf.nomeArquivo && (
              <p className="break-all text-xs text-gray-500">Arquivo: {resultadoPdf.nomeArquivo}</p>
            )}
            {resultadoPdf?.ok && (
              <p className="text-xs text-gray-500">O download foi iniciado. Verifique a pasta de downloads.</p>
            )}
            {resultadoPdf?.erro && <p className="text-sm text-red-600">{resultadoPdf.erro}</p>}
            <Botao variante="primario" onClick={() => setResultadoPdf(null)}>Fechar</Botao>
          </div>
        </Modal>
      </div>
    </LoginGate>
  )
}
