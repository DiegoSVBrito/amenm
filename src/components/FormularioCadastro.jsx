import { useState } from 'react'
import Botao from './Botao'
import {
  nomeEhValido,
  telefoneEhValido,
  textoLivreEhValido,
  validarDataNascimento,
} from '../utils/validacoes'

// Formulario controlado de cadastro/edicao de menor.
// Faz validacao completa no submit (nao so "nao-vazio").
//
// Props:
//   onSubmit   (dados) => void
//   onCancel   () => void
//   inicial    objeto com dados pre-existentes (modo edicao)
//   textoSubmit string
export default function FormularioCadastro({
  onSubmit,
  onCancel,
  inicial = {},
  textoSubmit = 'Salvar cadastro',
}) {
  const [form, setForm] = useState({
    nomeCrianca: '',
    dataNascimento: '',
    possuiAlergia: 'nao',
    qualAlergia: '',
    nomeResponsavel: '',
    telefone: '',
    endereco: '',
    contatoEmergencia: '',
    autoriza: false,
    consentimentoDados: false,
    ...inicial,
  })
  const [erros, setErros] = useState({})
  const [termoAberto, setTermoAberto] = useState(false)

  const set = (campo, valor) => {
    setForm((prev) => {
      const novo = { ...prev, [campo]: valor }
      // Limpa alergia fantasma ao desmarcar "possui alergia".
      if (campo === 'possuiAlergia' && valor === 'nao') {
        novo.qualAlergia = ''
      }
      return novo
    })
    // Limpa erro do campo ao digitar.
    if (erros[campo]) setErros((prev) => ({ ...prev, [campo]: undefined }))
  }

  const mascararTelefone = (valor) => {
    const digitos = valor.replace(/\D/g, '').slice(0, 11)
    if (digitos.length <= 2) return digitos
    if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
    if (digitos.length === 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
  }

  const validar = () => {
    const e = {}
    if (!nomeEhValido(form.nomeCrianca)) {
      e.nomeCrianca = 'Informe o nome completo da criança (somente letras).'
    }
    const dt = validarDataNascimento(form.dataNascimento)
    if (!dt.ok) e.dataNascimento = dt.erro
    if (form.possuiAlergia === 'sim' && !form.qualAlergia.trim()) {
      e.qualAlergia = 'Descreva a alergia ou troque para "Não".'
    }
    if (!nomeEhValido(form.nomeResponsavel)) {
      e.nomeResponsavel = 'Informe o nome do responsável (somente letras).'
    }
    if (!telefoneEhValido(form.telefone)) {
      e.telefone = 'Telefone inválido (DDD + número, 10 ou 11 dígitos).'
    }
    if (!textoLivreEhValido(form.endereco)) {
      e.endereco = 'Endereço incompleto (mínimo 3 caracteres).'
    }
    if (!textoLivreEhValido(form.contatoEmergencia)) {
      e.contatoEmergencia = 'Contato de emergência incompleto.'
    }
    if (!form.autoriza) e.autoriza = 'É necessário autorizar a participação.'
    if (!form.consentimentoDados) {
      e.consentimentoDados = 'É necessário consentir com o tratamento de dados.'
    }
    setErros(e)
    return Object.keys(e).length === 0
  }

  const submeter = (ev) => {
    ev.preventDefault()
    if (!validar()) return
    onSubmit({
      ...form,
      nomeCrianca: form.nomeCrianca.trim(),
      nomeResponsavel: form.nomeResponsavel.trim(),
      endereco: form.endereco.trim(),
      contatoEmergencia: form.contatoEmergencia.trim(),
      qualAlergia: form.qualAlergia.trim(),
    })
  }

  const inputErro = (campo) =>
    erros[campo] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''

  return (
    <form onSubmit={submeter} className="flex flex-col gap-4" noValidate>
      {/* Dados da crianca */}
      <fieldset className="rounded-lg border border-gray-200 p-3">
        <legend className="px-1 text-sm font-semibold text-gray-700">Dados da criança</legend>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-base" htmlFor="nomeCrianca">Nome da criança *</label>
            <input
              id="nomeCrianca"
              type="text"
              maxLength={80}
              className={`input-base ${inputErro('nomeCrianca')}`}
              value={form.nomeCrianca}
              onChange={(e) => set('nomeCrianca', e.target.value)}
              aria-invalid={Boolean(erros.nomeCrianca)}
              aria-describedby={erros.nomeCrianca ? 'erro-nomeCrianca' : undefined}
            />
            {erros.nomeCrianca && (
              <p id="erro-nomeCrianca" className="mt-1 text-xs text-red-600">{erros.nomeCrianca}</p>
            )}
          </div>
          <div>
            <label className="label-base" htmlFor="dataNascimento">Data de nascimento *</label>
            <input
              id="dataNascimento"
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              className={`input-base ${inputErro('dataNascimento')}`}
              value={form.dataNascimento}
              onChange={(e) => set('dataNascimento', e.target.value)}
              aria-invalid={Boolean(erros.dataNascimento)}
              aria-describedby={erros.dataNascimento ? 'erro-dataNascimento' : undefined}
            />
            {erros.dataNascimento && (
              <p id="erro-dataNascimento" className="mt-1 text-xs text-red-600">{erros.dataNascimento}</p>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="label-base">Possui alergia? *</legend>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio" name="alergia" value="nao"
                  checked={form.possuiAlergia === 'nao'}
                  onChange={() => set('possuiAlergia', 'nao')}
                />
                Não
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio" name="alergia" value="sim"
                  checked={form.possuiAlergia === 'sim'}
                  onChange={() => set('possuiAlergia', 'sim')}
                />
                Sim
              </label>
            </div>
          </fieldset>
          {form.possuiAlergia === 'sim' && (
            <div>
              <label className="label-base" htmlFor="qualAlergia">Qual alergia? *</label>
              <input
                id="qualAlergia" type="text" maxLength={120}
                className={`input-base ${inputErro('qualAlergia')}`}
                value={form.qualAlergia}
                onChange={(e) => set('qualAlergia', e.target.value)}
              />
              {erros.qualAlergia && (
                <p className="mt-1 text-xs text-red-600">{erros.qualAlergia}</p>
              )}
            </div>
          )}
        </div>
      </fieldset>

      {/* Dados do responsavel */}
      <fieldset className="rounded-lg border border-gray-200 p-3">
        <legend className="px-1 text-sm font-semibold text-gray-700">Dados do responsável</legend>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-base" htmlFor="nomeResponsavel">Nome do responsável *</label>
            <input
              id="nomeResponsavel" type="text" maxLength={80}
              className={`input-base ${inputErro('nomeResponsavel')}`}
              value={form.nomeResponsavel}
              onChange={(e) => set('nomeResponsavel', e.target.value)}
              aria-invalid={Boolean(erros.nomeResponsavel)}
            />
            {erros.nomeResponsavel && (
              <p className="mt-1 text-xs text-red-600">{erros.nomeResponsavel}</p>
            )}
          </div>
          <div>
            <label className="label-base" htmlFor="telefone">Telefone (WhatsApp) *</label>
            <input
              id="telefone" type="tel" inputMode="tel" maxLength={15}
              className={`input-base ${inputErro('telefone')}`}
              value={form.telefone}
              onChange={(e) => set('telefone', mascararTelefone(e.target.value))}
              placeholder="(XX) XXXXX-XXXX"
              aria-invalid={Boolean(erros.telefone)}
            />
            {erros.telefone && (
              <p className="mt-1 text-xs text-red-600">{erros.telefone}</p>
            )}
          </div>
        </div>
        <div className="mt-4">
          <label className="label-base" htmlFor="endereco">Endereço completo *</label>
          <input
            id="endereco" type="text" maxLength={200}
            className={`input-base ${inputErro('endereco')}`}
            value={form.endereco}
            onChange={(e) => set('endereco', e.target.value)}
            placeholder="Rua, número, bairro, cidade"
          />
          {erros.endereco && (
            <p className="mt-1 text-xs text-red-600">{erros.endereco}</p>
          )}
        </div>
        <div className="mt-4">
          <label className="label-base" htmlFor="contatoEmergencia">Contato de emergência *</label>
          <input
            id="contatoEmergencia" type="text" maxLength={120}
            className={`input-base ${inputErro('contatoEmergencia')}`}
            value={form.contatoEmergencia}
            onChange={(e) => set('contatoEmergencia', e.target.value)}
            placeholder="Nome e telefone para emergências"
          />
          {erros.contatoEmergencia && (
            <p className="mt-1 text-xs text-red-600">{erros.contatoEmergencia}</p>
          )}
        </div>
      </fieldset>

      {/* Autorizacoes */}
      <fieldset className="rounded-lg border border-gray-200 p-3">
        <legend className="px-1 text-sm font-semibold text-gray-700">Autorizações</legend>
        <div className="mt-2 flex flex-col gap-3">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-amenm-700 focus:ring-amenm-200"
              checked={form.autoriza}
              onChange={(e) => set('autoriza', e.target.checked)}
            />
            <span>
              Autorizo a participação do menor nas atividades e li e concordo com os{' '}
              <button
                type="button"
                className="font-semibold text-amenm-800 underline underline-offset-2"
                onClick={() => setTermoAberto((v) => !v)}
                aria-expanded={termoAberto}
              >
                termos de autorização
              </button>
              .
            </span>
          </label>
          {erros.autoriza && <p className="ml-7 text-xs text-red-600">{erros.autoriza}</p>}

          {termoAberto && (
            <TermoResumo />
          )}

          <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-amenm-700 focus:ring-amenm-200"
              checked={form.consentimentoDados}
              onChange={(e) => set('consentimentoDados', e.target.checked)}
            />
            <span>
              Consentimento de dados (LGPD): autorizo o tratamento dos dados
              pessoais aqui fornecidos para a organização das atividades e
              proteção do menor.
            </span>
          </label>
          {erros.consentimentoDados && (
            <p className="ml-7 text-xs text-red-600">{erros.consentimentoDados}</p>
          )}
        </div>
      </fieldset>

      <div className="flex justify-end gap-2">
        <Botao tipo="button" variante="secundario" onClick={onCancel}>
          Cancelar
        </Botao>
        <Botao tipo="submit" variante="primario">
          {textoSubmit}
        </Botao>
      </div>
    </form>
  )
}

// Resumo do termo exibido inline quando o usuario expande.
function TermoResumo() {
  return (
    <div className="ml-7 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
      <p className="font-semibold text-gray-700">Termos de Autorização:</p>
      <ul className="mt-1 list-disc space-y-1 pl-4">
        <li>Autorização para participação nas atividades da AMENM.</li>
        <li>Cuidados de saúde e primeiros socorros em caso de emergência.</li>
        <li>Uso de imagem para divulgação interna e fins não comerciais.</li>
        <li>Tratamento de dados conforme a LGPD (Lei 13.709/2018).</li>
      </ul>
      <p className="mt-2 italic">
        O termo completo será incluído no PDF gerado. Modelo — revisar com
        assessoria jurídica antes do uso oficial.
      </p>
    </div>
  )
}
