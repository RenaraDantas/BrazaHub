import AsyncStorage from "@react-native-async-storage/async-storage";
import { decode } from "base64-arraybuffer";
import { Directory, File, Paths } from "expo-file-system";
import { supabase } from "./supabase";

export const LIMITE_GALERIA = 12;
const MAX_BYTES = 5 * 1024 * 1024;
const arquivoLogo = "logo.jpg";
const slots = Array.from({ length: LIMITE_GALERIA }, (_, indice) =>
  `${String(indice + 1).padStart(2, "0")}.jpg`);

const arquivoFotoPublica = /^publica-(0[1-9]|1[0-2])\.jpg$/;

export type FotoLocal = { uri: string; base64: string };
export type FotoSalva = { caminho: string; url: string };

export function fotoDoSeletor(asset: { uri: string; base64?: string | null }): FotoLocal {
  if (!asset.base64) throw new Error("Não foi possível ler uma das imagens.");
  if (asset.base64.length > Math.ceil(MAX_BYTES / 3) * 4) {
    throw new Error("Selecione imagens de até 5 MB.");
  }
  return { uri: asset.uri, base64: asset.base64 };
}

function storage() {
  if (!supabase) throw new Error("A conexão com o Supabase precisa ser configurada.");
  return supabase.storage.from("brazahub-perfil");
}

async function listar(usuarioId: string) {
  const pasta = `${usuarioId}/galeria`;
  const { data, error } = await storage().list(pasta, { limit: 100, sortBy: { column: "name", order: "asc" } });
  if (error) throw error;
  return { pasta, arquivos: data.map(({ name }) => name).filter((name) => name.endsWith(".jpg")) };
}

export async function carregarMidia(
  usuarioId: string, validadeEmSegundos = 3600, somenteFotosPublicas = false,
) {
  const { pasta, arquivos: arquivosListados } = await listar(usuarioId);
  const arquivos = somenteFotosPublicas
    ? arquivosListados.filter((nome) => nome === arquivoLogo || arquivoFotoPublica.test(nome))
    : arquivosListados;
  if (!arquivos.length) return { logo: null, galeria: [] };
  const { data, error } = await storage().createSignedUrls(arquivos.map((nome) => `${pasta}/${nome}`), validadeEmSegundos);
  if (error) throw error;
  if (data.some((foto) => !foto.path || !foto.signedUrl || foto.error)) {
    throw new Error("Algumas fotos não puderam ser abertas. Tente novamente.");
  }
  const fotos = data.flatMap(({ path, signedUrl }) => path && signedUrl ? [{ caminho: path, url: signedUrl }] : []);
  return {
    logo: fotos.find(({ caminho }) => caminho.endsWith(`/${arquivoLogo}`)) ?? null,
    galeria: fotos.filter(({ caminho }) => !caminho.endsWith(`/${arquivoLogo}`)),
  };
}

export async function enviarLogo(usuarioId: string, bytes: ArrayBuffer) {
  const { error } = await storage().upload(`${usuarioId}/galeria/${arquivoLogo}`, bytes, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw error;
}

export async function enviarFoto(usuarioId: string, bytes: ArrayBuffer, publicar = false) {
  const nomesPossiveis = publicar ? slots.map((nome) => `publica-${nome}`) : slots;
  for (let tentativa = 0; tentativa < LIMITE_GALERIA; tentativa += 1) {
    const { pasta, arquivos } = await listar(usuarioId);
    const galeria = arquivos.filter((nome) => nome !== arquivoLogo);
    const vaga = nomesPossiveis.find((nome) => !galeria.includes(nome));
    if (galeria.length >= LIMITE_GALERIA || !vaga) throw new Error(`A galeria já tem ${LIMITE_GALERIA} fotos.`);
    const { error } = await storage().upload(`${pasta}/${vaga}`, bytes, {
      contentType: "image/jpeg",
      upsert: false,
    });
    if (!error) return;
    if (!/already exists|duplicate/i.test(error.message)) throw error;
  }
  throw new Error("A galeria mudou durante o envio. Atualize e tente novamente.");
}

export async function removerMidia(caminho: string) {
  const { error } = await storage().remove([caminho]);
  if (error) throw error;
}

type Pendentes = { pasta: string; logo: string | null; fotos: string[]; publicarFotos?: boolean };
const chave = (id: string) => `@brazahub/fotos-pendentes/${id}`;

export async function guardarMidiaDoCadastro(
  usuarioId: string, logo: FotoLocal | null, fotos: FotoLocal[], publicarFotos = false,
) {
  if (!logo && !fotos.length) return;
  const pasta = new Directory(Paths.document, `brazahub-midia-${usuarioId}-${Date.now()}`);
  pasta.create({ intermediates: true, idempotent: true });
  function guardar(foto: FotoLocal, nome: string) {
    const arquivo = new File(pasta, nome);
    arquivo.write(new Uint8Array(decode(foto.base64)));
    return arquivo.uri;
  }
  try {
    const pendentes: Pendentes = {
      pasta: pasta.uri,
      publicarFotos,
      logo: logo ? guardar(logo, "logo.jpg") : null,
      fotos: fotos.slice(0, LIMITE_GALERIA).map((foto, i) => guardar(foto, `foto-${i}.jpg`)),
    };
    await AsyncStorage.setItem(chave(usuarioId), JSON.stringify(pendentes));
  } catch (erro) {
    if (pasta.exists) pasta.delete();
    throw erro;
  }
}

const sincronizacoes = new Map<string, Promise<void>>();

export function sincronizarMidiaDoCadastro(usuarioId: string) {
  const andamento = sincronizacoes.get(usuarioId);
  if (andamento) return andamento;
  const envio = (async () => {
    const registro = await AsyncStorage.getItem(chave(usuarioId));
    if (!registro) return;
    const pendentes = JSON.parse(registro) as Pendentes;
    if (pendentes.logo) {
      await enviarLogo(usuarioId, await new File(pendentes.logo).arrayBuffer());
      pendentes.logo = null;
      await AsyncStorage.setItem(chave(usuarioId), JSON.stringify(pendentes));
    }
    while (pendentes.fotos.length) {
      await enviarFoto(usuarioId, await new File(pendentes.fotos[0]).arrayBuffer(), pendentes.publicarFotos === true);
      pendentes.fotos.shift();
      await AsyncStorage.setItem(chave(usuarioId), JSON.stringify(pendentes));
    }
    const pasta = new Directory(pendentes.pasta);
    if (pasta.exists) pasta.delete();
    await AsyncStorage.removeItem(chave(usuarioId));
  })().finally(() => sincronizacoes.delete(usuarioId));
  sincronizacoes.set(usuarioId, envio);
  return envio;
}
