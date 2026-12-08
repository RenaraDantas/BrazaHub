import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const chaveBloqueados = "brazahub:profissionais-bloqueados";
export const versaoRegrasPublicacao = "2026-12-08";

export const regrasPublicacao =
  "Publique apenas serviços reais e imagens que você tem autorização para usar. " +
  "São proibidos nudez, conteúdo sexual, violência explícita, assédio, discriminação, fraude, spam, " +
  "atividades ilegais e divulgação de dados de outras pessoas sem autorização. " +
  "O BrazaHub analisa denúncias e pode retirar conteúdo ou suspender anúncios que violem essas regras.";

export const motivosDenuncia = [
  ["improprio", "Imagem ou descrição imprópria"],
  ["fraude", "Fraude ou informação enganosa"],
  ["assedio", "Assédio, discriminação ou abuso"],
  ["privacidade", "Privacidade ou uso indevido de imagem"],
  ["outro", "Outra violação das regras"],
] as const;

export type MotivoDenuncia = (typeof motivosDenuncia)[number][0];
export type ProfissionalBloqueado = { id: string; nome: string };

export async function listarBloqueados(): Promise<ProfissionalBloqueado[]> {
  const dados = await AsyncStorage.getItem(chaveBloqueados);
  return dados ? JSON.parse(dados) as ProfissionalBloqueado[] : [];
}

let alteracaoBloqueios: Promise<void> = Promise.resolve();

export function alterarBloqueio(profissional: ProfissionalBloqueado, bloquear: boolean) {
  const operacao = alteracaoBloqueios.then(async () => {
    const lista = (await listarBloqueados()).filter(({ id }) => id !== profissional.id);
    if (bloquear) lista.push(profissional);
    await AsyncStorage.setItem(chaveBloqueados, JSON.stringify(lista));
  });
  alteracaoBloqueios = operacao.catch(() => {});
  return operacao;
}

export async function enviarDenuncia(id: string, foto: string | null, motivo: MotivoDenuncia) {
  if (!supabase) throw new Error("Conexão indisponível.");
  const { data, error } = await supabase.rpc("denunciar_profissional", {
    p_profissional_id: id, p_foto: foto, p_motivo: motivo,
  });
  if (error || !["recebida", "ja_enviada", "limite", "indisponivel"].includes(data)) {
    throw error ?? new Error("Resposta inesperada.");
  }
  return data as "recebida" | "ja_enviada" | "limite" | "indisponivel";
}
