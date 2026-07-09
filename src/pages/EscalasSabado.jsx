import { useCallback, useEffect, useMemo, useState } from 'react'
import { CATEGORIAS } from '../data/categorias'
import { useEscala } from '../hooks/useEscala'
import { useLocalStorage } from '../hooks/useLocalStorage'
import {
  TOTAL_FUNCOES,
  contarPreenchidas,
  formatarData,
  gerarTextoWhatsApp,
  montarUrlCompartilhamento,
  proximoSabado,
} from '../utils/escala'
import { supabaseConfigurado } from '../lib/supabaseClient'
import { listarEscalas } from '../services/escalasService'
import Botao from '../components/Botao'
import Card from '../components/Card'
import ConfirmacaoModal from '../components/ConfirmacaoModal'
import FuncaoCard from '../components/FuncaoCard'
import Modal from '../components/Modal'
import SeletorEscala from '../components/SeletorEscala'

export default function EscalasSabado() {
  // Data selecionada: persistida localmente para lembrar entre sessões.
  const [dataSel, setDataSel] = useLocalStorage('amenm:data-escala', null)
  const [novaDataOpen, setNovaDataOpen] = useState(false)
  const [novaData, setNovaData] = useState('')
  const [historico, setHistorico] = useState([])

  // Carrega histórico de escalas (apenas modo Supabase).
  useEffect(() => {
    if (!supabaseConfigurado) return
    listarEscalas()
      .then(setHistorico)
      .catch((e) => console.warn('Erro ao listar escalas:', e))
  }, [])

  // Hook principal: carrega a escala da data selecionada (ou próximo sábado).
  const { escala, carregando, erro, assumir, liberar, limpar, online } = useEscala(dataSel)

  // Geração de texto WhatsApp e progresso (memoizados).
  // Se nenhuma data foi selecionada, usa o próximo sábado (consistente com o hook useEscala).
  const dataObj = useMemo(
    () => (dataSel ? new Date(dataSel + 'T00:00:00') : proximoSabado()),
    [dataSel],
  )
  const dataFormatada = useMemo(() => formatarData(dataObj), [dataObj])

  const textoWhatsApp = useMemo(
    () => gerarTextoWhatsApp(dataFormatada, escala),
    [dataFormatada, escala],
  )
  const preenchidas = useMemo(() => contarPreenchidas(escala), [escala])
  const progresso = TOTAL_FUNCOES ? Math.round((preenchidas / TOTAL_FUNCOES) * 100) : 0

  // Modais.
  const [modalWhatsApp, setModalWhatsApp] = useState(false)
  const [modalCompartilhar, setModalCompartilhar] = useState(false)
  const [modalLimpar, setModalLimpar] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [linkCopiado, setLinkCopiado] = useState(false)

  // Link de compartilhamento: no modo online usa a URL com ?escala=data; no
  // modo local serializa a escala em base64 (fallback anterior).
  const urlCompartilhar = useMemo(() => {
    if (online && dataSel) {
      const url = new URL(window.location.href)
      url.search = `?escala=${dataSel}`
      url.hash = ''
      return url.toString()
    }
    return montarUrlCompartilhamento(escala)
  }, [online, dataSel, escala])

  const copiar = async (texto, aoSucesso) => {
    try {
      await navigator.clipboard.writeText(texto)
      aoSucesso(true)
      setTimeout(() => aoSucesso(false), 2000)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = texto
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      let ok = false
      try { ok = document.execCommand('copy') } catch { ok = false }
      document.body.removeChild(ta)
      if (ok) {
        aoSucesso(true)
        setTimeout(() => aoSucesso(false), 2000)
      } else {
        alert('Não foi possível copiar automaticamente.')
      }
    }
  }

  const selecionarNova = () => {
    if (!novaData) return
    setDataSel(novaData)
    setNovaData('')
    setNovaDataOpen(false)
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Seletor de escala (histórico) — só no modo online */}
      <SeletorEscala
        visivel={supabaseConfigurado}
        dataAtual={dataSel}
        escalas={historico}
        onSelecionar={setDataSel}
        onNovaEscala={() => setNovaDataOpen(true)}
      />

      {/* Modal nova data */}
      <Modal aberto={novaDataOpen} aoFechar={() => setNovaDataOpen(false)} titulo="Nova escala" largura="sm">
        <p className="mb-3 text-sm text-gray-600">Escolha a data (sábado) da nova escala:</p>
        <input
          type="date"
          className="input-base mb-3"
          value={novaData}
          onChange={(e) => setNovaData(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Botao variante="fantasma" onClick={() => setNovaDataOpen(false)}>Cancelar</Botao>
          <Botao variante="primario" onClick={selecionarNova} disabled={!novaData}>Criar</Botao>
        </div>
      </Modal>

      {/* Cabeçalho com data + progresso (com ARIA) */}
      <header className="card-base bg-gradient-to-br from-amenm-50 to-white p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amenm-800">
              {dataSel ? 'Escala de' : 'Próximo sábado'}
            </p>
            <h1 className="mt-0.5 text-xl font-bold text-gray-800 sm:text-2xl">
              {carregando ? 'Carregando...' : dataFormatada}
            </h1>
          </div>
          {online && (
            <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" aria-hidden="true" />
              Ao vivo
            </span>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200"
            role="progressbar"
            aria-valuenow={preenchidas}
            aria-valuemin={0}
            aria-valuemax={TOTAL_FUNCOES}
            aria-label={`Progresso: ${preenchidas} de ${TOTAL_FUNCOES} vagas preenchidas`}
          >
            <div className="h-full bg-amenm-600 transition-all" style={{ width: `${progresso}%` }} />
          </div>
          <span className="text-xs font-medium text-gray-700">
            {preenchidas}/{TOTAL_FUNCOES} vagas
          </span>
        </div>
        {online && (
          <p className="mt-2 text-xs text-gray-500">
            ✓ Alterações aparecem para todos em tempo real.
          </p>
        )}
      </header>

      {erro && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {erro}
        </div>
      )}

      {/* Ações */}
      <div className="flex flex-wrap gap-2">
        <Botao variante="whatsapp" className="flex-1 sm:flex-none" onClick={() => setModalWhatsApp(true)} disabled={carregando}>
          <span aria-hidden="true">📋</span> Gerar Texto para WhatsApp
        </Botao>
        <Botao variante="secundario" onClick={() => setModalCompartilhar(true)} disabled={carregando || preenchidas === 0 && !online}>
          <span aria-hidden="true">🔗</span> Compartilhar escala
        </Botao>
        <Botao variante="secundario" onClick={() => setModalLimpar(true)} disabled={preenchidas === 0}>
          <span aria-hidden="true">🧹</span> Limpar
        </Botao>
      </div>

      {/* Cards por categoria */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {CATEGORIAS.map((cat) => (
          <Card key={cat.id} titulo={cat.nome} emoji={cat.emoji}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {cat.funcoes.map((f) => (
                <FuncaoCard
                  key={f.id}
                  funcao={f}
                  voluntario={escala[f.id] || null}
                  onAssumir={assumir}
                  onLiberar={liberar}
                />
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Modal WhatsApp */}
      <Modal aberto={modalWhatsApp} aoFechar={() => setModalWhatsApp(false)} titulo="Texto para WhatsApp">
        <pre className="mb-4 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg bg-gray-50 p-3 font-sans text-sm text-gray-800">
          {textoWhatsApp}
        </pre>
        <div className="flex gap-2">
          <Botao variante="whatsapp" className="flex-1" onClick={() => copiar(textoWhatsApp, setCopiado)}>
            {copiado
              ? <><span aria-hidden="true">✅</span> Copiado!</>
              : <><span aria-hidden="true">📋</span> Copiar para a área de transferência</>}
          </Botao>
          <Botao variante="fantasma" onClick={() => setModalWhatsApp(false)}>Fechar</Botao>
        </div>
      </Modal>

      {/* Modal compartilhar */}
      <Modal aberto={modalCompartilhar} aoFechar={() => setModalCompartilhar(false)} titulo="Compartilhar escala">
        <p className="mb-2 text-sm text-gray-600">
          {online
            ? 'Envie este link no grupo. Quem abrir verá a escala e poderá assumir vagas — todos veem as mudanças ao vivo.'
            : 'Gere um link com a escala atual para enviar no grupo.'}
        </p>
        {urlCompartilhar ? (
          <>
            <input
              readOnly
              value={urlCompartilhar}
              onFocus={(e) => e.target.select()}
              className="input-base mb-3 text-xs"
              aria-label="Link da escala"
            />
            <div className="flex gap-2">
              <Botao variante="primario" className="flex-1" onClick={() => copiar(urlCompartilhar, setLinkCopiado)}>
                {linkCopiado
                  ? <><span aria-hidden="true">✅</span> Link copiado!</>
                  : <><span aria-hidden="true">🔗</span> Copiar link</>}
              </Botao>
              <Botao variante="fantasma" onClick={() => setModalCompartilhar(false)}>Fechar</Botao>
            </div>
          </>
        ) : (
          <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
            Preencha ao menos uma vaga para gerar um link.
          </p>
        )}
      </Modal>

      {/* Modal limpar */}
      <ConfirmacaoModal
        aberto={modalLimpar}
        titulo="Limpar escala"
        mensagem="Limpar toda a escala atual? Todas as vagas preenchidas serão liberadas."
        textoOk="Limpar"
        varianteOk="perigo"
        onConfirmar={() => { limpar(); setModalLimpar(false) }}
        onCancelar={() => setModalLimpar(false)}
      />
    </div>
  )
}
