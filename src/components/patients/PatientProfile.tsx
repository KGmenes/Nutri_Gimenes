import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  Calendar,
  User,
  HeartPulse,
  Coffee,
  Plus,
  CheckCircle2,
  MessageCircle,
  Save,
  TrendingDown,
  Pencil,
  Trash2,
  History,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { PlanosAlimentaresSection } from './PlanosAlimentaresSection';
import {
  Paciente,
  Consulta,
  PlanoAlimentar,
  ConsultaAuditoria,
  createConsulta,
  updatePaciente,
  fetchPlanosAlimentares,
  fetchConsultasAuditoria,
  updateConsultaComAuditoria,
  deleteConsultaComAuditoria,
  recoverConsultaComAuditoria,
} from '@/services/patientsService';
import { authClient } from '@/lib/auth';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate, calculateAge, calculateIMC } from '@/lib/formatters';

interface PatientProfileProps {
  paciente: Paciente;
  consultas: Consulta[];
  onBack: () => void;
  onRefresh: () => Promise<void>;
  successMessage?: string | null;
}

type ProfileTab = 'pessoal' | 'clinico' | 'habitos';

const formatArrayField = (val: unknown): string => {
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'string') return val;
  return '';
};

const toDateInputValue = (val: unknown): string => {
  if (!val) return '';
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? '' : val.toISOString().split('T')[0];
  }
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
};

export const PatientProfile: React.FC<PatientProfileProps> = ({
  paciente,
  consultas,
  onBack,
  onRefresh,
  successMessage,
}) => {
  const { user } = useAuth();

  // ==========================================
  // SEÇÃO 1: DADOS DO PACIENTE (EDITÁVEL)
  // ==========================================
  const [activeTab, setActiveTab] = useState<ProfileTab>('pessoal');
  const [savingPaciente, setSavingPaciente] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Aba Pessoal
  const [nome, setNome] = useState(paciente.nome || '');
  const [dataNascimento, setDataNascimento] = useState(
    toDateInputValue(paciente.data_nascimento)
  );
  const [sexo, setSexo] = useState(paciente.sexo || 'Feminino');
  const [telefone, setTelefone] = useState(paciente.telefone || '');
  const [whatsapp, setWhatsapp] = useState(paciente.whatsapp || '');
  const [email, setEmail] = useState(paciente.email || '');

  // Aba Clínico
  const [pesoInicial, setPesoInicial] = useState(
    paciente.peso_inicial !== null && paciente.peso_inicial !== undefined ? String(paciente.peso_inicial) : ''
  );
  const [altura, setAltura] = useState(
    paciente.altura !== null && paciente.altura !== undefined ? String(paciente.altura) : ''
  );
  const [objetivosTexto, setObjetivosTexto] = useState(
    formatArrayField(paciente.objetivos)
  );
  const [objetivoLivre, setObjetivoLivre] = useState(paciente.objetivo_texto || '');
  const [nivelAtividade, setNivelAtividade] = useState(paciente.nivel_atividade || 'Sedentário');
  const [patologiasTexto, setPatologiasTexto] = useState(
    formatArrayField(paciente.patologias)
  );
  const [restricoesTexto, setRestricoesTexto] = useState(
    formatArrayField(paciente.restricoes_alimentares)
  );
  const [alergiasTexto, setAlergiasTexto] = useState(
    formatArrayField(paciente.alergias)
  );
  const [medicamentos, setMedicamentos] = useState(paciente.medicamentos || '');
  const [suplementos, setSuplementos] = useState(paciente.suplementos || '');

  // Aba Hábitos
  const [refeicoesPorDia, setRefeicoesPorDia] = useState(
    paciente.refeicoes_por_dia !== null && paciente.refeicoes_por_dia !== undefined
      ? String(paciente.refeicoes_por_dia)
      : ''
  );
  const [horarioAcorda, setHorarioAcorda] = useState(paciente.horario_acorda || '');
  const [horarioDorme, setHorarioDorme] = useState(paciente.horario_dorme || '');
  const [litrosAgua, setLitrosAgua] = useState(
    paciente.litros_agua !== null && paciente.litros_agua !== undefined ? String(paciente.litros_agua) : ''
  );
  const [atividadeFisica, setAtividadeFisica] = useState(Boolean(paciente.atividade_fisica));
  const [atividadeFisicaDescricao, setAtividadeFisicaDescricao] = useState(
    paciente.atividade_fisica_descricao || ''
  );
  const [observacoes, setObservacoes] = useState(paciente.observacoes || '');

  // Sincroniza estados quando o paciente prop atualizar
  useEffect(() => {
    setNome(paciente.nome || '');
    setDataNascimento(toDateInputValue(paciente.data_nascimento));
    setSexo(paciente.sexo || 'Feminino');
    setTelefone(paciente.telefone || '');
    setWhatsapp(paciente.whatsapp || '');
    setEmail(paciente.email || '');
    setPesoInicial(
      paciente.peso_inicial !== null && paciente.peso_inicial !== undefined ? String(paciente.peso_inicial) : ''
    );
    setAltura(paciente.altura !== null && paciente.altura !== undefined ? String(paciente.altura) : '');
    setObjetivosTexto(formatArrayField(paciente.objetivos));
    setObjetivoLivre(paciente.objetivo_texto || '');
    setNivelAtividade(paciente.nivel_atividade || 'Sedentário');
    setPatologiasTexto(formatArrayField(paciente.patologias));
    setRestricoesTexto(formatArrayField(paciente.restricoes_alimentares));
    setAlergiasTexto(formatArrayField(paciente.alergias));
    setMedicamentos(paciente.medicamentos || '');
    setSuplementos(paciente.suplementos || '');
    setRefeicoesPorDia(
      paciente.refeicoes_por_dia !== null && paciente.refeicoes_por_dia !== undefined
        ? String(paciente.refeicoes_por_dia)
        : ''
    );
    setHorarioAcorda(paciente.horario_acorda || '');
    setHorarioDorme(paciente.horario_dorme || '');
    setLitrosAgua(
      paciente.litros_agua !== null && paciente.litros_agua !== undefined ? String(paciente.litros_agua) : ''
    );
    setAtividadeFisica(Boolean(paciente.atividade_fisica));
    setAtividadeFisicaDescricao(paciente.atividade_fisica_descricao || '');
    setObservacoes(paciente.observacoes || '');
  }, [paciente]);

  const parseList = (str: string): string[] | null => {
    const items = str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return items.length > 0 ? items : null;
  };

  const handleSavePaciente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    if (!nome.trim()) {
      setActiveTab('pessoal');
      setSaveError('O nome completo é obrigatório.');
      return;
    }

    setSavingPaciente(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      await updatePaciente(paciente.id, user.id, {
        nome: nome.trim(),
        data_nascimento: dataNascimento || null,
        sexo: sexo || null,
        telefone: telefone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim().toLowerCase() || null,
        peso_inicial: pesoInicial ? parseFloat(pesoInicial) : null,
        altura: altura ? parseFloat(altura) : null,
        objetivos: parseList(objetivosTexto),
        objetivo_texto: objetivoLivre.trim() || null,
        nivel_atividade: nivelAtividade || null,
        patologias: parseList(patologiasTexto),
        restricoes_alimentares: parseList(restricoesTexto),
        alergias: parseList(alergiasTexto),
        medicamentos: medicamentos.trim() || null,
        suplementos: suplementos.trim() || null,
        refeicoes_por_dia: refeicoesPorDia ? parseInt(refeicoesPorDia, 10) : null,
        horario_acorda: horarioAcorda.trim() || null,
        horario_dorme: horarioDorme.trim() || null,
        litros_agua: litrosAgua ? parseFloat(litrosAgua) : null,
        atividade_fisica: atividadeFisica,
        atividade_fisica_descricao: atividadeFisica ? atividadeFisicaDescricao.trim() || null : null,
        observacoes: observacoes.trim() || null,
      });

      await onRefresh();
      setSaveSuccess('Alterações salvas com sucesso!');
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      console.error('Erro ao atualizar paciente:', err);
      setSaveError('Falha ao salvar alterações no banco Neon. Tente novamente.');
    } finally {
      setSavingPaciente(false);
    }
  };

  // ==========================================
  // SEÇÃO 2: CONSULTAS & MODAL NOVA CONSULTA
  // ==========================================
  const [isNewConsultaModalOpen, setIsNewConsultaModalOpen] = useState(false);
  const [consultaData, setConsultaData] = useState(() => new Date().toISOString().split('T')[0]);
  const [consultaPeso, setConsultaPeso] = useState('');
  const [consultaCintura, setConsultaCintura] = useState('');
  const [consultaQuadril, setConsultaQuadril] = useState('');
  const [consultaGordura, setConsultaGordura] = useState('');
  const [consultaRetorno, setConsultaRetorno] = useState('');
  const [consultaObs, setConsultaObs] = useState('');
  const [salvandoConsulta, setSalvandoConsulta] = useState(false);
  const [erroConsulta, setErroConsulta] = useState<string | null>(null);

  const handleSalvarConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoConsulta(true);
    setErroConsulta(null);

    try {
      await createConsulta({
        paciente_id: paciente.id,
        data_consulta: consultaData,
        peso: consultaPeso ? parseFloat(consultaPeso) : null,
        cintura: consultaCintura ? parseFloat(consultaCintura) : null,
        quadril: consultaQuadril ? parseFloat(consultaQuadril) : null,
        percentual_gordura: consultaGordura ? parseFloat(consultaGordura) : null,
        proximo_retorno: consultaRetorno || null,
        observacoes: consultaObs.trim() || null,
      });

      await onRefresh();
      setIsNewConsultaModalOpen(false);

      setConsultaData(new Date().toISOString().split('T')[0]);
      setConsultaPeso('');
      setConsultaCintura('');
      setConsultaQuadril('');
      setConsultaGordura('');
      setConsultaRetorno('');
      setConsultaObs('');
    } catch (err: any) {
      console.error('Erro ao registrar consulta:', err);
      setErroConsulta('Falha ao salvar consulta no banco Neon. Tente novamente.');
    } finally {
      setSalvandoConsulta(false);
    }
  };

  // ==========================================
  // SEÇÃO 3: PLANOS ALIMENTARES
  // ==========================================
  const [planos, setPlanos] = useState<PlanoAlimentar[]>([]);
  const [loadingPlanos, setLoadingPlanos] = useState(true);
  const [auditoria, setAuditoria] = useState<ConsultaAuditoria[]>([]);
  const [showAuditoria, setShowAuditoria] = useState(false);

  // ==========================================
  // MODAL DE CONFIRMAÇÃO + LOGIN/SENHA + EDIÇÃO DE CONSULTA
  // ==========================================
  type AuthAction =
    | { type: 'edit'; consulta: Consulta }
    | { type: 'delete'; consulta: Consulta }
    | { type: 'recover'; consultaId: string };

  const [pendingAuthAction, setPendingAuthAction] = useState<AuthAction | null>(null);
  const [authEmail, setAuthEmail] = useState(user?.email || '');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifyingAuth, setVerifyingAuth] = useState(false);

  const [editingConsulta, setEditingConsulta] = useState<Consulta | null>(null);
  const [editData, setEditData] = useState('');
  const [editPeso, setEditPeso] = useState('');
  const [editCintura, setEditCintura] = useState('');
  const [editQuadril, setEditQuadril] = useState('');
  const [editGordura, setEditGordura] = useState('');
  const [editRetorno, setEditRetorno] = useState('');
  const [editObs, setEditObs] = useState('');
  const [savingEditConsulta, setSavingEditConsulta] = useState(false);

  const carregarPlanos = async () => {
    setLoadingPlanos(true);
    try {
      const data = await fetchPlanosAlimentares(paciente.id);
      setPlanos(data);
    } finally {
      setLoadingPlanos(false);
    }
  };

  const carregarAuditoria = async () => {
    const data = await fetchConsultasAuditoria(paciente.id);
    setAuditoria(data);
  };

  useEffect(() => {
    carregarPlanos();
    carregarAuditoria();
  }, [paciente.id]);

  const openAuthModal = (action: AuthAction) => {
    setPendingAuthAction(action);
    setAuthEmail(user?.email || '');
    setAuthPassword('');
    setAuthError(null);
  };

  const handleConfirmAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAuthAction) return;

    setVerifyingAuth(true);
    setAuthError(null);

    try {
      const result = await authClient.signIn.email({
        email: authEmail.trim(),
        password: authPassword,
      });

      if (result?.error) {
        setAuthError('Login ou senha inválidos. Verifique suas credenciais.');
        setVerifyingAuth(false);
        return;
      }

      const verifiedEmail = authEmail.trim();

      if (pendingAuthAction.type === 'delete') {
        await deleteConsultaComAuditoria(pendingAuthAction.consulta, verifiedEmail);
        await onRefresh();
        await carregarAuditoria();
        setPendingAuthAction(null);
      } else if (pendingAuthAction.type === 'recover') {
        await recoverConsultaComAuditoria(
          pendingAuthAction.consultaId,
          paciente.id,
          verifiedEmail
        );
        await onRefresh();
        await carregarAuditoria();
        setPendingAuthAction(null);
      } else if (pendingAuthAction.type === 'edit') {
        const c = pendingAuthAction.consulta;
        setEditingConsulta(c);
        setEditData(toDateInputValue(c.data_consulta));
        setEditPeso(c.peso !== null && c.peso !== undefined ? String(c.peso) : '');
        setEditCintura(c.cintura !== null && c.cintura !== undefined ? String(c.cintura) : '');
        setEditQuadril(c.quadril !== null && c.quadril !== undefined ? String(c.quadril) : '');
        setEditGordura(
          c.percentual_gordura !== null && c.percentual_gordura !== undefined
            ? String(c.percentual_gordura)
            : ''
        );
        setEditRetorno(toDateInputValue(c.proximo_retorno));
        setEditObs(c.observacoes || '');
        setPendingAuthAction(null);
      }
    } catch (err) {
      console.error('Erro na verificação de credenciais:', err);
      setAuthError('Não foi possível validar suas credenciais. Tente novamente.');
    } finally {
      setVerifyingAuth(false);
    }
  };

  const handleSalvarEdicaoConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConsulta) return;
    setSavingEditConsulta(true);

    try {
      await updateConsultaComAuditoria(
        editingConsulta,
        {
          data_consulta: editData,
          peso: editPeso ? parseFloat(editPeso) : null,
          cintura: editCintura ? parseFloat(editCintura) : null,
          quadril: editQuadril ? parseFloat(editQuadril) : null,
          percentual_gordura: editGordura ? parseFloat(editGordura) : null,
          proximo_retorno: editRetorno || null,
          observacoes: editObs.trim() || null,
        },
        authEmail.trim() || user?.email || 'usuario'
      );
      await onRefresh();
      await carregarAuditoria();
      setEditingConsulta(null);
    } catch (err) {
      console.error('Erro ao salvar edição da consulta:', err);
    } finally {
      setSavingEditConsulta(false);
    }
  };

  // Cálculos do cabeçalho
  const idade = calculateAge(paciente.data_nascimento);
  const pesoMaisRecente = consultas[0]?.peso || paciente.peso_inicial || null;
  const imcInfo = calculateIMC(pesoMaisRecente, paciente.altura || null);
  const whatsappClean = paciente.whatsapp ? paciente.whatsapp.replace(/\D/g, '') : '';

  // Dados para o gráfico (ordem cronológica crescente: mais antiga -> mais recente)
  const consultasComPeso = [...consultas]
    .filter((c) => c.peso !== null && c.peso !== undefined && !isNaN(Number(c.peso)))
    .sort((a, b) => new Date(a.data_consulta).getTime() - new Date(b.data_consulta).getTime());

  const renderWeightChart = () => {
    if (consultasComPeso.length === 0) {
      return (
        <div className="h-52 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center text-center p-6">
          <TrendingDown className="w-8 h-8 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-600">Nenhuma consulta registrada ainda</p>
          <p className="text-xs text-slate-400 mt-1">
            Registre uma consulta com peso para visualizar a curva de evolução.
          </p>
        </div>
      );
    }

    const weights = consultasComPeso.map((c) => Number(c.peso));
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const padding = maxW === minW ? 2 : (maxW - minW) * 0.2;
    const yMin = Math.max(0, minW - padding);
    const yMax = maxW + padding;

    const width = 640;
    const height = 200;
    const padLeft = 44;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const points = consultasComPeso.map((c, idx) => {
      const x =
        consultasComPeso.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (consultasComPeso.length - 1)) * plotW;
      const y = padTop + plotH - ((Number(c.peso) - yMin) / (yMax - yMin || 1)) * plotH;
      return { x, y, peso: Number(c.peso), data: c.data_consulta };
    });

    const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
    const areaPoints = `${points[0].x},${padTop + plotH} ${polylinePoints} ${points[points.length - 1].x},${padTop + plotH}`;

    return (
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 min-w-[460px]">
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid horizontal */}
          {[0, 0.5, 1].map((t, i) => {
            const y = padTop + t * plotH;
            const val = (yMax - t * (yMax - yMin)).toFixed(1);
            return (
              <g key={i}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
                  {val}
                </text>
              </g>
            );
          })}

          {/* Área */}
          {points.length > 1 && <polygon points={areaPoints} fill="url(#weightAreaGrad)" />}

          {/* Linha */}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke="#059669"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {/* Pontos e rótulos */}
          {points.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="4.5" fill="#ffffff" stroke="#059669" strokeWidth="2.5" />
              <text x={p.x} y={p.y - 10} textAnchor="middle" className="fill-slate-800 text-[11px] font-semibold">
                {p.peso} kg
              </text>
              <text x={p.x} y={height - 10} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {formatDate(p.data)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Banner de sucesso vindo do cadastro */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/90 flex items-center gap-3 text-emerald-900 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium">{successMessage}</p>
        </div>
      )}

      {/* Cabeçalho do Perfil */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={onBack} className="border-slate-200 text-slate-700">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{paciente.nome}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
              {idade !== null && <span>{idade} anos</span>}
              {paciente.sexo && <span>• {paciente.sexo}</span>}
              {pesoMaisRecente && <span>• Peso atual: {pesoMaisRecente} kg</span>}
              {imcInfo && <span>• IMC: {imcInfo.imc} ({imcInfo.classificacao})</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {whatsappClean && (
            <a
              href={`https://wa.me/55${whatsappClean}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          )}
          <Button
            onClick={() => setIsNewConsultaModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Nova Consulta
          </Button>
        </div>
      </div>

      {/* ============================================================
          SEÇÃO 1 — DADOS DO PACIENTE (3 ABAS EDITÁVEIS)
      ============================================================ */}
      <Card className="border-slate-200/80 shadow-xs bg-white">
        <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              Dados do Paciente
            </CardTitle>
            <CardDescription className="text-xs">
              Edite as informações pessoais, clínicas e de hábitos diretamente abaixo
            </CardDescription>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('pessoal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'pessoal'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Pessoal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('clinico')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'clinico'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              Clínico
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('habitos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'habitos'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" />
              Hábitos
            </button>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSavePaciente} className="space-y-5">
            {saveSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {saveSuccess}
              </div>
            )}
            {saveError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {saveError}
              </div>
            )}

            {activeTab === 'pessoal' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Nome completo *</label>
                  <Input value={nome} onChange={(e) => setNome(e.target.value)} required className="text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Data de Nascimento</label>
                  <Input
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Sexo</label>
                  <select
                    value={sexo}
                    onChange={(e) => setSexo(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Telefone</label>
                  <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} className="text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">WhatsApp</label>
                  <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">E-mail</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="text-sm" />
                </div>
              </div>
            )}

            {activeTab === 'clinico' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Peso inicial (kg)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={pesoInicial}
                    onChange={(e) => setPesoInicial(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Altura (cm)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={altura}
                    onChange={(e) => setAltura(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Nível de atividade</label>
                  <select
                    value={nivelAtividade}
                    onChange={(e) => setNivelAtividade(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="Sedentário">Sedentário</option>
                    <option value="Levemente ativo">Levemente ativo</option>
                    <option value="Moderadamente ativo">Moderadamente ativo</option>
                    <option value="Muito ativo">Muito ativo</option>
                    <option value="Extremamente ativo">Extremamente ativo</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Objetivos (separados por vírgula)
                  </label>
                  <Input
                    value={objetivosTexto}
                    onChange={(e) => setObjetivosTexto(e.target.value)}
                    placeholder="Ex: Emagrecimento, Hipertrofia"
                    className="text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Descrição do objetivo</label>
                  <Input
                    value={objetivoLivre}
                    onChange={(e) => setObjetivoLivre(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Patologias (separadas por vírgula)
                  </label>
                  <Input
                    value={patologiasTexto}
                    onChange={(e) => setPatologiasTexto(e.target.value)}
                    placeholder="Ex: Diabetes, Hipertensão"
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Restrições alimentares (separadas por vírgula)
                  </label>
                  <Input
                    value={restricoesTexto}
                    onChange={(e) => setRestricoesTexto(e.target.value)}
                    placeholder="Ex: Lactose, Glúten"
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Alergias (separadas por vírgula)
                  </label>
                  <Input
                    value={alergiasTexto}
                    onChange={(e) => setAlergiasTexto(e.target.value)}
                    placeholder="Ex: Amendoim, Ovo"
                    className="text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Medicamentos em uso</label>
                    <Input
                      value={medicamentos}
                      onChange={(e) => setMedicamentos(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Suplementos</label>
                    <Input
                      value={suplementos}
                      onChange={(e) => setSuplementos(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'habitos' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Refeições por dia</label>
                  <Input
                    type="number"
                    value={refeicoesPorDia}
                    onChange={(e) => setRefeicoesPorDia(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Horário que acorda</label>
                  <Input
                    value={horarioAcorda}
                    onChange={(e) => setHorarioAcorda(e.target.value)}
                    placeholder="07:00"
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Horário que dorme</label>
                  <Input
                    value={horarioDorme}
                    onChange={(e) => setHorarioDorme(e.target.value)}
                    placeholder="23:00"
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Água (litros/dia)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={litrosAgua}
                    onChange={(e) => setLitrosAgua(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2 pt-1">
                  <input
                    id="atividadeFisicaCheck"
                    type="checkbox"
                    checked={atividadeFisica}
                    onChange={(e) => setAtividadeFisica(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="atividadeFisicaCheck" className="text-xs font-semibold text-slate-700">
                    Pratica atividade física regularmente
                  </label>
                </div>
                {atividadeFisica && (
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Descrição da atividade física
                    </label>
                    <Input
                      value={atividadeFisicaDescricao}
                      onChange={(e) => setAtividadeFisicaDescricao(e.target.value)}
                      placeholder="Ex: Musculação 4x na semana"
                      className="text-sm"
                    />
                  </div>
                )}
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Observações gerais</label>
                  <textarea
                    rows={3}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button
                type="submit"
                disabled={savingPaciente}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {savingPaciente ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ============================================================
          SEÇÃO 2 — CONSULTAS (GRÁFICO + LISTA + MODAL)
      ============================================================ */}
      <Card className="border-slate-200/80 shadow-xs bg-white">
        <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Consultas e Evolução de Peso ({consultas.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Gráfico de evolução de peso e histórico completo de atendimentos
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAuditoria((prev) => !prev)}
              className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <History className="w-3.5 h-3.5 mr-1.5" />
              Histórico de Edições ({auditoria.length})
            </Button>
            <Button
              size="sm"
              onClick={() => setIsNewConsultaModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Nova Consulta
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-6">
          {/* Gráfico de evolução de peso sempre visível */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Evolução de Peso (kg)
            </h3>
            {renderWeightChart()}
          </div>

          {/* Lista de consultas em ordem cronológica decrescente */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Histórico de Consultas
            </h3>
            {consultas.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/50 text-center text-sm text-slate-500">
                Nenhuma consulta registrada ainda. Clique em <strong>Nova Consulta</strong> para adicionar.
              </div>
            ) : (
              <div className="space-y-3">
                {consultas.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/40 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-emerald-600" />
                        {formatDate(c.data_consulta)}
                      </span>
                      <div className="flex items-center gap-2">
                        {c.proximo_retorno && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                            Próximo retorno: {formatDate(c.proximo_retorno)}
                          </span>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openAuthModal({ type: 'edit', consulta: c })}
                          className="h-7 px-2.5 text-xs border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="w-3 h-3 mr-1" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openAuthModal({ type: 'delete', consulta: c })}
                          className="h-7 px-2.5 text-xs border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-2">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                        <span className="text-slate-400 block">Peso</span>
                        <span className="font-semibold text-slate-800">
                          {c.peso !== null && c.peso !== undefined ? `${c.peso} kg` : '—'}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                        <span className="text-slate-400 block">Cintura</span>
                        <span className="font-semibold text-slate-800">
                          {c.cintura !== null && c.cintura !== undefined ? `${c.cintura} cm` : '—'}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                        <span className="text-slate-400 block">Quadril</span>
                        <span className="font-semibold text-slate-800">
                          {c.quadril !== null && c.quadril !== undefined ? `${c.quadril} cm` : '—'}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-100">
                        <span className="text-slate-400 block">% Gordura</span>
                        <span className="font-semibold text-slate-800">
                          {c.percentual_gordura !== null && c.percentual_gordura !== undefined
                            ? `${c.percentual_gordura}%`
                            : '—'}
                        </span>
                      </div>
                    </div>

                    {c.observacoes && (
                      <p className="text-xs text-slate-600 mt-3 bg-white p-2.5 rounded-lg border border-slate-100">
                        <strong className="text-slate-700">Observações:</strong> {c.observacoes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Painel de Histórico de Edições, Exclusões e Recuperações */}
          {showAuditoria && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-emerald-600" />
                Histórico de Edições, Exclusões e Recuperações
              </h3>
              {auditoria.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Nenhuma edição, exclusão ou recuperação registrada até o momento.
                </p>
              ) : (
                <div className="space-y-2">
                  {auditoria.map((item) => {
                    const badgeStyle =
                      item.acao === 'EXCLUSAO'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : item.acao === 'RECUPERACAO'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200';
                    const labelAcao =
                      item.acao === 'EXCLUSAO'
                        ? 'Exclusão'
                        : item.acao === 'RECUPERACAO'
                        ? 'Recuperação'
                        : 'Edição';

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-md border font-semibold ${badgeStyle}`}>
                              {labelAcao}
                            </span>
                            <span className="font-semibold text-slate-800">
                              {new Date(item.created_at).toLocaleString('pt-BR')}
                            </span>
                            <span className="text-slate-500">por {item.usuario_email}</span>
                          </div>
                          {item.dados_anteriores?.data_consulta && (
                            <p className="text-slate-600">
                              Consulta de {formatDate(item.dados_anteriores.data_consulta)}
                              {item.dados_anteriores.peso ? ` • Peso: ${item.dados_anteriores.peso} kg` : ''}
                            </p>
                          )}
                        </div>

                        {item.acao === 'EXCLUSAO' && item.consulta_deletada && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openAuthModal({ type: 'recover', consultaId: item.consulta_id })}
                            className="h-7 px-2.5 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 self-start sm:self-auto"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Recuperar Consulta
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============================================================
          SEÇÃO 3 — PLANOS ALIMENTARES
      ============================================================ */}
      <PlanosAlimentaresSection
        paciente={paciente}
        pesoAtual={pesoMaisRecente}
        planos={planos}
        loadingPlanos={loadingPlanos}
        onPlanoSaved={carregarPlanos}
      />

      {/* ============================================================
          MODAL: NOVA CONSULTA
      ============================================================ */}
      {isNewConsultaModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Nova Consulta</h2>
              <button
                type="button"
                onClick={() => setIsNewConsultaModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarConsulta} className="p-6 space-y-4">
              {erroConsulta && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {erroConsulta}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Data da consulta *</label>
                  <Input
                    type="date"
                    required
                    value={consultaData}
                    onChange={(e) => setConsultaData(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Peso atual (kg)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 70.5"
                    value={consultaPeso}
                    onChange={(e) => setConsultaPeso(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Cintura (cm, opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 80"
                    value={consultaCintura}
                    onChange={(e) => setConsultaCintura(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quadril (cm, opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 98"
                    value={consultaQuadril}
                    onChange={(e) => setConsultaQuadril(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">% de gordura (opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 22.5"
                    value={consultaGordura}
                    onChange={(e) => setConsultaGordura(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Próximo retorno</label>
                  <Input
                    type="date"
                    value={consultaRetorno}
                    onChange={(e) => setConsultaRetorno(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Observações</label>
                <textarea
                  rows={3}
                  value={consultaObs}
                  onChange={(e) => setConsultaObs(e.target.value)}
                  placeholder="Anotações sobre a consulta, evolução, queixas..."
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsNewConsultaModalOpen(false)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={salvandoConsulta}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {salvandoConsulta ? 'Salvando...' : 'Salvar consulta'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: CONFIRMAÇÃO + LOGIN E SENHA
      ============================================================ */}
      {pendingAuthAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                Confirmação de Segurança
              </h2>
              <button
                type="button"
                onClick={() => setPendingAuthAction(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmAuthAction} className="p-6 space-y-4">
              <p className="text-sm text-slate-700">
                {pendingAuthAction.type === 'delete'
                  ? 'Tem certeza que deseja excluir esta consulta? Esta ação ficará registrada no histórico.'
                  : pendingAuthAction.type === 'recover'
                  ? 'Tem certeza que deseja recuperar esta consulta excluída? Esta ação ficará registrada no histórico.'
                  : 'Tem certeza que deseja editar esta consulta? Esta ação ficará registrada no histórico.'}
              </p>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {authError}
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Login (E-mail) *</label>
                <Input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Senha *</label>
                <Input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Digite sua senha para confirmar"
                  className="text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAuthAction(null)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={verifyingAuth}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {verifyingAuth ? 'Verificando...' : 'Confirmar'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: EDITAR CONSULTA
      ============================================================ */}
      {editingConsulta && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Editar Consulta</h2>
              <button
                type="button"
                onClick={() => setEditingConsulta(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarEdicaoConsulta} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Data da consulta *</label>
                  <Input
                    type="date"
                    required
                    value={editData}
                    onChange={(e) => setEditData(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Peso atual (kg)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editPeso}
                    onChange={(e) => setEditPeso(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Cintura (cm, opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editCintura}
                    onChange={(e) => setEditCintura(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quadril (cm, opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editQuadril}
                    onChange={(e) => setEditQuadril(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">% de gordura (opcional)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editGordura}
                    onChange={(e) => setEditGordura(e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Próximo retorno</label>
                  <Input
                    type="date"
                    value={editRetorno}
                    onChange={(e) => setEditRetorno(e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Observações</label>
                <textarea
                  rows={3}
                  value={editObs}
                  onChange={(e) => setEditObs(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingConsulta(null)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={savingEditConsulta}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {savingEditConsulta ? 'Salvando...' : 'Salvar edição'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
