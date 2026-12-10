import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FileText,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Save,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  PenLine,
} from 'lucide-react';
import { Paciente, PlanoAlimentar, savePlanoAlimentar } from '@/services/patientsService';
import { formatDate } from '@/lib/formatters';

interface RefeicoesDia {
  cafe_da_manha: string[];
  lanche_manha: string[];
  almoco: string[];
  lanche_tarde: string[];
  jantar: string[];
}

interface DiaPlano {
  dia: string;
  refeicoes: RefeicoesDia;
}

interface PlanoSemanalData {
  plano_semanal: DiaPlano[];
}

interface PlanosAlimentaresSectionProps {
  paciente: Paciente;
  pesoAtual?: number | null;
  planos: PlanoAlimentar[];
  loadingPlanos: boolean;
  onPlanoSaved: () => Promise<void>;
}

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

const REFEICOES_CONFIG: { key: keyof RefeicoesDia; label: string }[] = [
  { key: 'cafe_da_manha', label: 'Café da Manhã' },
  { key: 'lanche_manha', label: 'Lanche da Manhã' },
  { key: 'almoco', label: 'Almoço' },
  { key: 'lanche_tarde', label: 'Lanche da Tarde' },
  { key: 'jantar', label: 'Jantar' },
];

const LOADING_MESSAGES = [
  'Analisando perfil do paciente...',
  'Verificando restrições e alergias...',
  'IA montando cardápio semanal...',
  'Ajustando opções de refeições...',
];

function createEmptyPlano(): PlanoSemanalData {
  return {
    plano_semanal: DIAS_SEMANA.map((dia) => ({
      dia,
      refeicoes: {
        cafe_da_manha: ['', '', '', '', ''],
        lanche_manha: ['', '', '', '', ''],
        almoco: ['', '', '', '', ''],
        lanche_tarde: ['', '', '', '', ''],
        jantar: ['', '', '', '', ''],
      },
    })),
  };
}

function normalizePlanoData(raw: any): PlanoSemanalData | null {
  if (!raw || !Array.isArray(raw.plano_semanal) || raw.plano_semanal.length === 0) {
    return null;
  }

  const ensureFive = (arr: unknown): string[] => {
    const list = Array.isArray(arr) ? arr.map((v) => String(v ?? '')) : [];
    while (list.length < 5) list.push('');
    return list.slice(0, 5);
  };

  return {
    plano_semanal: DIAS_SEMANA.map((diaPadrao, idx) => {
      const item = raw.plano_semanal[idx] || {};
      const ref = item.refeicoes || {};
      return {
        dia: item.dia || diaPadrao,
        refeicoes: {
          cafe_da_manha: ensureFive(ref.cafe_da_manha),
          lanche_manha: ensureFive(ref.lanche_manha),
          almoco: ensureFive(ref.almoco),
          lanche_tarde: ensureFive(ref.lanche_tarde),
          jantar: ensureFive(ref.jantar),
        },
      };
    }),
  };
}

export const PlanosAlimentaresSection: React.FC<PlanosAlimentaresSectionProps> = ({
  paciente,
  pesoAtual,
  planos,
  loadingPlanos,
  onPlanoSaved,
}) => {
  const [generating, setGenerating] = useState(false);
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingPlano, setEditingPlano] = useState<PlanoSemanalData | null>(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [savingPlano, setSavingPlano] = useState(false);

  const [expandedPlanoId, setExpandedPlanoId] = useState<string | null>(null);
  const [historyDayIndexMap, setHistoryDayIndexMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!generating) return;
    const interval = setInterval(() => {
      setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [generating]);

  const handleGerarComIA = async () => {
    setGenerating(true);
    setLoadingMsgIndex(0);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await fetch('/api/gerar-plano', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paciente: {
            nome: paciente.nome,
            sexo: paciente.sexo,
            peso_atual: pesoAtual ?? paciente.peso_inicial,
            altura: paciente.altura,
            objetivos: paciente.objetivos,
            objetivo_texto: paciente.objetivo_texto,
            nivel_atividade: paciente.nivel_atividade,
            patologias: paciente.patologias,
            restricoes_alimentares: paciente.restricoes_alimentares,
            alergias: paciente.alergias,
            medicamentos: paciente.medicamentos,
            suplementos: paciente.suplementos,
            refeicoes_por_dia: paciente.refeicoes_por_dia,
            horario_acorda: paciente.horario_acorda,
            horario_dorme: paciente.horario_dorme,
            litros_agua: paciente.litros_agua,
            atividade_fisica: paciente.atividade_fisica,
            atividade_fisica_descricao: paciente.atividade_fisica_descricao,
            observacoes: paciente.observacoes,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Falha ao gerar plano.');
      }

      const normalized = normalizePlanoData(data);
      if (!normalized) {
        throw new Error('Formato inválido retornado pela IA.');
      }

      setEditingPlano(normalized);
      setActiveDayIndex(0);
    } catch (err) {
      console.error('Erro ao gerar plano com IA:', err);
      setErrorMsg(
        'Não foi possível gerar o plano com IA no momento. Deseja tentar novamente ou criar um Plano Manual?'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCriarPlanoManual = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingPlano(createEmptyPlano());
    setActiveDayIndex(0);
  };

  const handleUpdateMealOption = (
    dayIdx: number,
    mealKey: keyof RefeicoesDia,
    optionIdx: number,
    value: string
  ) => {
    setEditingPlano((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, plano_semanal: [...prev.plano_semanal] };
      const day = { ...updated.plano_semanal[dayIdx] };
      const refeicoes = { ...day.refeicoes };
      const options = [...refeicoes[mealKey]];
      options[optionIdx] = value;
      refeicoes[mealKey] = options;
      day.refeicoes = refeicoes;
      updated.plano_semanal[dayIdx] = day;
      return updated;
    });
  };

  const handleSalvarPlano = async () => {
    if (!editingPlano) return;
    setSavingPlano(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await savePlanoAlimentar(paciente.id, JSON.stringify(editingPlano));
      await onPlanoSaved();
      setEditingPlano(null);
      setSuccessMsg('Plano alimentar salvo com sucesso!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Erro ao salvar plano alimentar:', err);
      setErrorMsg('Falha ao salvar o plano alimentar no banco Neon. Tente novamente.');
    } finally {
      setSavingPlano(false);
    }
  };

  const renderSavedPlanoContent = (plano: PlanoAlimentar) => {
    const safeFallback =
      typeof plano.conteudo === 'string'
        ? plano.conteudo
        : JSON.stringify(plano.conteudo ?? '', null, 2);

    try {
      const parsed =
        typeof plano.conteudo === 'string'
          ? JSON.parse(plano.conteudo)
          : plano.conteudo;
      const normalized = normalizePlanoData(parsed);
      if (!normalized) {
        return (
          <div className="p-4 bg-white text-sm text-slate-700 whitespace-pre-wrap border-t border-slate-100">
            {safeFallback}
          </div>
        );
      }

      const selectedDayIdx = historyDayIndexMap[plano.id] ?? 0;
      const currentDay = normalized.plano_semanal[selectedDayIdx];

      return (
        <div className="p-4 bg-white border-t border-slate-100 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {normalized.plano_semanal.map((d, idx) => (
              <button
                key={d.dia}
                type="button"
                onClick={() =>
                  setHistoryDayIndexMap((prev) => ({ ...prev, [plano.id]: idx }))
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  selectedDayIdx === idx
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d.dia}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {REFEICOES_CONFIG.map(({ key, label }) => {
              const items = currentDay.refeicoes[key].filter((v) => v.trim() !== '');
              return (
                <div key={key} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1.5">
                    {label}
                  </h4>
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Sem opções registradas</p>
                  ) : (
                    <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                      {items.map((opt, i) => (
                        <li key={i}>{opt}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    } catch {
      return (
        <div className="p-4 bg-white text-sm text-slate-700 whitespace-pre-wrap border-t border-slate-100">
          {safeFallback}
        </div>
      );
    }
  };

  const activeDay = editingPlano?.plano_semanal[activeDayIndex];

  return (
    <Card className="border-slate-200/80 shadow-xs bg-white">
      <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            Planos Alimentares ({planos.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Gere cardápios semanais personalizados com IA ou crie manualmente
          </CardDescription>
        </div>

        <Button
          type="button"
          onClick={handleGerarComIA}
          disabled={generating}
          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4 mr-1.5" />
          {generating ? 'Gerando...' : 'Gerar Plano com IA'}
        </Button>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {/* Loading visual com mensagens dinâmicas */}
        {generating && (
          <div className="p-5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-3 text-emerald-900">
            <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin shrink-0" />
            <div>
              <p className="text-sm font-semibold">{LOADING_MESSAGES[loadingMsgIndex]}</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Isso pode levar alguns segundos enquanto a IA estrutura os 7 dias.
              </p>
            </div>
          </div>
        )}

        {/* Feedback de sucesso */}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {successMsg}
          </div>
        )}

        {/* Feedback de erro com fallback manual */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-3">
            <div className="flex items-start gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleGerarComIA}
                className="text-xs border-red-300 text-red-700 hover:bg-red-100"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                Tentar novamente
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleCriarPlanoManual}
                className="text-xs bg-slate-800 hover:bg-slate-900 text-white"
              >
                <PenLine className="w-3.5 h-3.5 mr-1.5" />
                Criar Plano Manual
              </Button>
            </div>
          </div>
        )}

        {/* Editor Interativo por Abas (7 dias) */}
        {editingPlano && activeDay && (
          <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Editor do Plano Semanal
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingPlano(null)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingPlano}
                  onClick={handleSalvarPlano}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {savingPlano ? 'Salvando...' : 'Salvar Plano Alimentar'}
                </Button>
              </div>
            </div>

            {/* Abas dos 7 dias */}
            <div className="flex flex-wrap gap-1.5">
              {editingPlano.plano_semanal.map((d, idx) => (
                <button
                  key={d.dia}
                  type="button"
                  onClick={() => setActiveDayIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeDayIndex === idx
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {d.dia}
                </button>
              ))}
            </div>

            {/* Refeições do dia ativo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {REFEICOES_CONFIG.map(({ key, label }) => (
                <div key={key} className="p-3.5 rounded-xl bg-white border border-slate-200/80 space-y-2">
                  <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    {label}
                  </h4>
                  <div className="space-y-2">
                    {activeDay.refeicoes[key].map((val, optIdx) => (
                      <Input
                        key={optIdx}
                        value={val}
                        onChange={(e) =>
                          handleUpdateMealOption(activeDayIndex, key, optIdx, e.target.value)
                        }
                        placeholder={`Opção ${optIdx + 1}`}
                        className="text-xs h-8"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Histórico de planos salvos */}
        {loadingPlanos ? (
          <p className="text-xs text-slate-400">Carregando planos alimentares...</p>
        ) : planos.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
            <FileText className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">Nenhum plano alimentar gerado ainda</p>
          </div>
        ) : (
          <div className="space-y-3">
            {planos.map((plano) => {
              const isExpanded = expandedPlanoId === plano.id;
              return (
                <div key={plano.id} className="rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedPlanoId(isExpanded ? null : plano.id)}
                    className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-left transition-colors"
                  >
                    <span className="text-sm font-semibold text-slate-800">
                      Plano Alimentar — {formatDate(plano.created_at)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  {isExpanded && renderSavedPlanoContent(plano)}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
