import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const chaveInstalacao = "brazahub:identificador-visitas";
let identificadorEmUso: Promise<string> | undefined;

function obterIdentificador(cliente: NonNullable<typeof supabase>) {
  identificadorEmUso ??= (async () => {
    const guardado = await AsyncStorage.getItem(chaveInstalacao);
    if (guardado) return guardado;

    const { data, error } = await cliente.rpc("criar_identificador_visitas");
    if (error) throw error;
    if (typeof data !== "string") throw new Error("Identificador de instalação indisponível.");
    await AsyncStorage.setItem(chaveInstalacao, data);
    return data;
  })().catch((erro) => {
    identificadorEmUso = undefined;
    throw erro;
  });
  return identificadorEmUso;
}

export async function registrarVisitaUnica(cliente: NonNullable<typeof supabase>, profissionalId: string) {
  const instalacaoId = await obterIdentificador(cliente);
  const { error } = await cliente.rpc("registrar_visita_unica", {
    profissional_id: profissionalId,
    instalacao_id: instalacaoId,
  });
  if (error) throw error;
}
