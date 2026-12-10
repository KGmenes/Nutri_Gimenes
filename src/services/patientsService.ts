import { sql } from '@/lib/db';

export interface Consulta {
  id: string;
  paciente_id: string;
  data_consulta: string;
  peso?: number | null;
  cintura?: number | null;
  quadril?: number | null;
  percentual_gordura?: number | null;
  observacoes?: string | null;
  proximo_retorno?: string | null;
  created_at: string;
}

export interface Paciente {
  id: string;
  nutricionista_id: string;
  nome: string;
  data_nascimento?: string | null;
  sexo?: string | null;
  telefone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  peso_inicial?: number | null;
  altura?: number | null;
  objetivos?: string[] | null;
  objetivo_texto?: string | null;
  nivel_atividade?: string | null;
  patologias?: string[] | null;
  restricoes_alimentares?: string[] | null;
  alergias?: string[] | null;
  medicamentos?: string | null;
  suplementos?: string | null;
  refeicoes_por_dia?: number | null;
  horario_acorda?: string | null;
  horario_dorme?: string | null;
  litros_agua?: number | null;
  atividade_fisica?: boolean | null;
  atividade_fisica_descricao?: string | null;
  observacoes?: string | null;
  created_at: string;
  total_consultas?: number;
  ultima_consulta?: string | null;
  proximo_retorno?: string | null;
}

export async function fetchPacientes(nutricionistaId: string): Promise<Paciente[]> {
  if (!nutricionistaId) return [];

  const rows = await sql`
    SELECT 
      p.*,
      COUNT(c.id)::int as total_consultas,
      MAX(c.data_consulta)::text as ultima_consulta,
      MAX(c.proximo_retorno)::text as proximo_retorno
    FROM public.pacientes p
    LEFT JOIN public.consultas c ON c.paciente_id = p.id
    WHERE p.nutricionista_id = ${nutricionistaId}
    GROUP BY p.id
    ORDER BY p.nome ASC
  `;

  return (rows || []).map((r: any) => ({
    ...r,
    total_consultas: Number(r.total_consultas || 0),
  }));
}

export async function fetchPacienteDetalhes(
  pacienteId: string,
  nutricionistaId: string
): Promise<{ paciente: Paciente; consultas: Consulta[] } | null> {
  const pacientes = await sql`
    SELECT * FROM public.pacientes 
    WHERE id = ${pacienteId} AND nutricionista_id = ${nutricionistaId}
  `;

  if (!pacientes || pacientes.length === 0) return null;

  const consultas = await sql`
    SELECT * FROM public.consultas 
    WHERE paciente_id = ${pacienteId} AND deleted_at IS NULL
    ORDER BY data_consulta DESC
  `;

  return {
    paciente: pacientes[0] as Paciente,
    consultas: (consultas || []) as Consulta[],
  };
}

export async function createPaciente(data: Partial<Paciente> & { nome: string; nutricionista_id: string }): Promise<Paciente> {
  const rows = await sql`
    INSERT INTO public.pacientes (
      nutricionista_id,
      nome,
      data_nascimento,
      sexo,
      telefone,
      whatsapp,
      email,
      peso_inicial,
      altura,
      objetivos,
      objetivo_texto,
      nivel_atividade,
      patologias,
      restricoes_alimentares,
      alergias,
      medicamentos,
      suplementos,
      refeicoes_por_dia,
      horario_acorda,
      horario_dorme,
      litros_agua,
      atividade_fisica,
      atividade_fisica_descricao,
      observacoes
    ) VALUES (
      ${data.nutricionista_id},
      ${data.nome},
      ${data.data_nascimento || null},
      ${data.sexo || null},
      ${data.telefone || null},
      ${data.whatsapp || null},
      ${data.email || null},
      ${data.peso_inicial || null},
      ${data.altura || null},
      ${data.objetivos || null},
      ${data.objetivo_texto || null},
      ${data.nivel_atividade || null},
      ${data.patologias || null},
      ${data.restricoes_alimentares || null},
      ${data.alergias || null},
      ${data.medicamentos || null},
      ${data.suplementos || null},
      ${data.refeicoes_por_dia || null},
      ${data.horario_acorda || null},
      ${data.horario_dorme || null},
      ${data.litros_agua || null},
      ${data.atividade_fisica !== undefined ? data.atividade_fisica : null},
      ${data.atividade_fisica_descricao || null},
      ${data.observacoes || null}
    )
    RETURNING *
  `;

  return rows[0] as Paciente;
}

export async function createConsulta(data: {
  paciente_id: string;
  data_consulta: string;
  peso?: number | null;
  cintura?: number | null;
  quadril?: number | null;
  percentual_gordura?: number | null;
  observacoes?: string | null;
  proximo_retorno?: string | null;
}): Promise<Consulta> {
  const rows = await sql`
    INSERT INTO public.consultas (
      paciente_id,
      data_consulta,
      peso,
      cintura,
      quadril,
      percentual_gordura,
      observacoes,
      proximo_retorno
    ) VALUES (
      ${data.paciente_id},
      ${data.data_consulta},
      ${data.peso || null},
      ${data.cintura || null},
      ${data.quadril || null},
      ${data.percentual_gordura || null},
      ${data.observacoes || null},
      ${data.proximo_retorno || null}
    )
    RETURNING *
  `;

  return rows[0] as Consulta;
}

export interface PlanoAlimentar {
  id: string;
  paciente_id: string;
  conteudo: string;
  created_at: string;
}

export async function updatePaciente(
  pacienteId: string,
  nutricionistaId: string,
  data: Partial<Paciente>
): Promise<Paciente> {
  const rows = await sql`
    UPDATE public.pacientes
    SET
      nome = ${data.nome ?? ''},
      data_nascimento = ${data.data_nascimento || null},
      sexo = ${data.sexo || null},
      telefone = ${data.telefone || null},
      whatsapp = ${data.whatsapp || null},
      email = ${data.email || null},
      peso_inicial = ${data.peso_inicial ?? null},
      altura = ${data.altura ?? null},
      objetivos = ${data.objetivos || null},
      objetivo_texto = ${data.objetivo_texto || null},
      nivel_atividade = ${data.nivel_atividade || null},
      patologias = ${data.patologias || null},
      restricoes_alimentares = ${data.restricoes_alimentares || null},
      alergias = ${data.alergias || null},
      medicamentos = ${data.medicamentos || null},
      suplementos = ${data.suplementos || null},
      refeicoes_por_dia = ${data.refeicoes_por_dia ?? null},
      horario_acorda = ${data.horario_acorda || null},
      horario_dorme = ${data.horario_dorme || null},
      litros_agua = ${data.litros_agua ?? null},
      atividade_fisica = ${data.atividade_fisica !== undefined ? data.atividade_fisica : null},
      atividade_fisica_descricao = ${data.atividade_fisica_descricao || null},
      observacoes = ${data.observacoes || null}
    WHERE id = ${pacienteId} AND nutricionista_id = ${nutricionistaId}
    RETURNING *
  `;

  return rows[0] as Paciente;
}

export async function fetchPlanosAlimentares(pacienteId: string): Promise<PlanoAlimentar[]> {
  try {
    const rows = await sql`
      SELECT * FROM public.planos_alimentares
      WHERE paciente_id = ${pacienteId}
      ORDER BY created_at DESC
    `;
    return (rows || []) as PlanoAlimentar[];
  } catch (err) {
    console.warn('Tabela planos_alimentares ainda não disponível ou vazia:', err);
    return [];
  }
}

export async function savePlanoAlimentar(
  pacienteId: string,
  conteudo: string
): Promise<PlanoAlimentar> {
  const rows = await sql`
    INSERT INTO public.planos_alimentares (
      paciente_id,
      conteudo
    ) VALUES (
      ${pacienteId},
      ${conteudo}
    )
    RETURNING *
  `;
  return rows[0] as PlanoAlimentar;
}

export interface ConsultaAuditoria {
  id: string;
  consulta_id: string;
  paciente_id: string;
  acao: 'EDICAO' | 'EXCLUSAO' | 'RECUPERACAO';
  usuario_email: string;
  dados_anteriores?: any;
  dados_novos?: any;
  created_at: string;
  consulta_deletada?: boolean;
}

export async function fetchConsultasAuditoria(pacienteId: string): Promise<ConsultaAuditoria[]> {
  try {
    const rows = await sql`
      SELECT 
        a.*,
        (c.deleted_at IS NOT NULL) as consulta_deletada
      FROM public.consultas_auditoria a
      LEFT JOIN public.consultas c ON c.id = a.consulta_id
      WHERE a.paciente_id = ${pacienteId}
      ORDER BY a.created_at DESC
    `;
    return (rows || []) as ConsultaAuditoria[];
  } catch (err) {
    console.warn('Erro ao buscar auditoria de consultas:', err);
    return [];
  }
}

export async function updateConsultaComAuditoria(
  consultaAnterior: Consulta,
  novosDados: {
    data_consulta: string;
    peso?: number | null;
    cintura?: number | null;
    quadril?: number | null;
    percentual_gordura?: number | null;
    observacoes?: string | null;
    proximo_retorno?: string | null;
  },
  usuarioEmail: string
): Promise<Consulta> {
  const rows = await sql`
    UPDATE public.consultas
    SET
      data_consulta = ${novosDados.data_consulta},
      peso = ${novosDados.peso ?? null},
      cintura = ${novosDados.cintura ?? null},
      quadril = ${novosDados.quadril ?? null},
      percentual_gordura = ${novosDados.percentual_gordura ?? null},
      observacoes = ${novosDados.observacoes ?? null},
      proximo_retorno = ${novosDados.proximo_retorno ?? null}
    WHERE id = ${consultaAnterior.id}
    RETURNING *
  `;

  await sql`
    INSERT INTO public.consultas_auditoria (
      consulta_id,
      paciente_id,
      acao,
      usuario_email,
      dados_anteriores,
      dados_novos
    ) VALUES (
      ${consultaAnterior.id},
      ${consultaAnterior.paciente_id},
      'EDICAO',
      ${usuarioEmail},
      ${JSON.stringify(consultaAnterior)},
      ${JSON.stringify(novosDados)}
    )
  `;

  return rows[0] as Consulta;
}

export async function deleteConsultaComAuditoria(
  consulta: Consulta,
  usuarioEmail: string
): Promise<void> {
  await sql`
    UPDATE public.consultas
    SET deleted_at = NOW()
    WHERE id = ${consulta.id}
  `;

  await sql`
    INSERT INTO public.consultas_auditoria (
      consulta_id,
      paciente_id,
      acao,
      usuario_email,
      dados_anteriores
    ) VALUES (
      ${consulta.id},
      ${consulta.paciente_id},
      'EXCLUSAO',
      ${usuarioEmail},
      ${JSON.stringify(consulta)}
    )
  `;
}

export async function recoverConsultaComAuditoria(
  consultaId: string,
  pacienteId: string,
  usuarioEmail: string
): Promise<void> {
  await sql`
    UPDATE public.consultas
    SET deleted_at = NULL
    WHERE id = ${consultaId}
  `;

  await sql`
    INSERT INTO public.consultas_auditoria (
      consulta_id,
      paciente_id,
      acao,
      usuario_email
    ) VALUES (
      ${consultaId},
      ${pacienteId},
      'RECUPERACAO',
      ${usuarioEmail}
    )
  `;
}

