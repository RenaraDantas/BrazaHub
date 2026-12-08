import { Feather } from "@expo/vector-icons";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DenunciaCatalogo from "../../components/DenunciaCatalogo";
import { alterarBloqueio, listarBloqueados } from "../../services/moderacaoCatalogo";
import LogoProfissional from "../../components/LogoProfissional";
import { carregarMidia, type FotoSalva } from "../../services/midiaPerfil";
import { supabase } from "../../services/supabase";
import { registrarVisitaUnica } from "../../services/visitasPerfil";

const verde = "#17463B";
const creme = "#FFF8ED";
const texto = "#263630";
const fotosPorFila = 3;

type Perfil = {
  id: string;
  nome_empresa: string;
  area_atuacao: string;
  cidade: string;
  sobre_mim: string | null;
  telefone: string | null;
  email: string | null;
  endereco_publico: string | null;
  galeria_publica: boolean;
};

function voltar() {
  if (router.canGoBack()) router.back();
  else router.replace("/buscarServicos");
}

function abrirContato(url: string) {
  void Linking.openURL(url).catch(() => {
    Alert.alert("Contato indisponível", "Não foi possível abrir esse contato neste aparelho.");
  });
}

function abrirLocalizacao(localizacao: string) {
  const consulta = encodeURIComponent(`${localizacao}, United Kingdom`);
  const url = `https://www.google.com/maps/search/?api=1&query=${consulta}`;

  void Linking.openURL(url).catch(() => {
    Alert.alert("Mapa indisponível", "Não foi possível abrir o Google Maps neste aparelho.");
  });
}

export default function PerfilProfissionalPublico() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [fotos, setFotos] = useState<FotoSalva[]>([]);
  const [fotoAberta, setFotoAberta] = useState<number | null>(null);
  const [denuncia, setDenuncia] = useState<{ id: string; foto: string | null } | null>(null);
  const [bloqueando, setBloqueando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [carregandoFotos, setCarregandoFotos] = useState(false);
  const [erroFotos, setErroFotos] = useState(false);
  const [erroPerfil, setErroPerfil] = useState(false);
  const [revisao, setRevisao] = useState(0);
  const visitaRegistrada = useRef<string | null>(null);

  useFocusEffect(useCallback(() => {
    const cliente = supabase;
    let ativo = true;
    setPerfil(null);
    setFotos([]);
    setFotoAberta(null);
    setErroPerfil(false);
    setErroFotos(false);
    setCarregando(true);
    setCarregandoFotos(false);

    async function carregar() {
      if (!id || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
        setCarregando(false);
        return;
      }

      try {
        if (!cliente) throw new Error("Supabase indisponível");
        const bloqueios = await listarBloqueados();
        if (!ativo || bloqueios.some((item) => item.id === id)) return;
        const { data, error } = await cliente.from("catalogo_profissionais")
          .select("id,nome_empresa,area_atuacao,cidade,sobre_mim,telefone,email,endereco_publico,galeria_publica")
          .eq("id", id).maybeSingle();
        if (!ativo) return;
        if (error) throw error;
        if (!data) return;
        setPerfil(data);
        if (visitaRegistrada.current !== data.id) {
          visitaRegistrada.current = data.id;
          void registrarVisitaUnica(cliente, data.id).catch(() => {
            if (visitaRegistrada.current === data.id) visitaRegistrada.current = null;
            console.warn("Não foi possível registrar a visita ao perfil.");
          });
        }

        setCarregandoFotos(true);
        setCarregando(false);
        try {
          const { galeria } = await carregarMidia(id, 300, !data.galeria_publica);
          if (ativo) setFotos(galeria);
        } catch {
          if (ativo) setErroFotos(true);
        } finally {
          if (ativo) setCarregandoFotos(false);
        }
      } catch {
        if (ativo) setErroPerfil(true);
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => { ativo = false; };
  }, [id, revisao]));

  function confirmarBloqueio() {
    if (!perfil || bloqueando) return;
    const profissional = { id: perfil.id, nome: perfil.nome_empresa };
    Alert.alert("Bloquear profissional?", "Este anúncio será ocultado do catálogo neste aparelho. Você pode desbloqueá-lo em Profissionais bloqueados.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Bloquear", style: "destructive", onPress: async () => {
        setBloqueando(true);
        try {
          await alterarBloqueio(profissional, true);
          voltar();
        } catch {
          Alert.alert("Não foi possível bloquear", "Tente novamente.");
          setBloqueando(false);
        }
      } },
    ]);
  }

  const localizacao = perfil?.endereco_publico?.trim() || perfil?.cidade?.trim();
  const filas = Array.from({ length: Math.ceil(fotos.length / fotosPorFila) },
    (_, indice) => fotos.slice(indice * fotosPorFila, (indice + 1) * fotosPorFila));

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" onPress={voltar} style={styles.voltar}>
          <Feather name="arrow-left" size={22} color={verde} />
          <Text style={styles.link}>Voltar</Text>
        </Pressable>

        {carregando ? (
          <ActivityIndicator accessibilityLabel="Carregando perfil" color={verde} />
        ) : perfil ? (
          <>
            <View style={styles.identidade}>
              <View style={styles.bordaLogo}>
                <LogoProfissional key={perfil.id} id={perfil.id} tamanho={120} />
              </View>
              <View style={styles.identidadeTexto}>
                <Text accessibilityRole="header" style={styles.nome}>{perfil.nome_empresa}</Text>
                <Text style={styles.link}>{perfil.area_atuacao}</Text>
              </View>
            </View>

            <View style={styles.caixa}>
              <Text accessibilityRole="header" style={styles.titulo}>Serviços</Text>
              <Text style={styles.texto}>{perfil.sobre_mim || perfil.area_atuacao}</Text>
            </View>

            <View style={styles.caixa}>
              <Text accessibilityRole="header" style={styles.titulo}>Localização</Text>
              {localizacao ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Abrir ${localizacao} no Google Maps`}
                  onPress={() => abrirLocalizacao(localizacao)}
                  style={styles.contato}
                >
                  <Feather name="map-pin" size={18} color={verde} />
                  <Text style={[styles.link, styles.linkLocalizacao]}>{localizacao}</Text>
                </Pressable>
              ) : (
                <Text style={styles.texto}>Localização indisponível.</Text>
              )}
            </View>

            <View style={styles.caixa}>
              <Text accessibilityRole="header" style={styles.titulo}>Fotos dos trabalhos</Text>
              {carregandoFotos && <ActivityIndicator accessibilityLabel="Carregando fotos" color={verde} />}
              {erroFotos && (
                <Pressable accessibilityRole="button" onPress={() => setRevisao((atual) => atual + 1)}>
                  <Text style={styles.link}>Tentar carregar fotos novamente</Text>
                </Pressable>
              )}
              {!carregandoFotos && !erroFotos && fotos.length === 0 && (
                <Text style={styles.texto}>Nenhuma foto publicada neste perfil.</Text>
              )}
              {filas.length > 0 && (
                <View style={styles.galeria}>
                  {filas.map((fila, indiceFila) => (
                    <View key={fila[0].caminho} style={styles.filaFotos}>
                      {fila.map((foto, indiceColuna) => {
                        const indice = indiceFila * fotosPorFila + indiceColuna;
                        return (
                          <Pressable
                            key={foto.caminho}
                            accessibilityRole="button"
                            accessibilityLabel={`Ampliar foto ${indice + 1}`}
                            onPress={() => setFotoAberta(indice)}
                            style={[styles.celulaFoto, styles.miniatura]}
                          >
                            <Image source={{ uri: foto.url }} style={styles.foto} />
                          </Pressable>
                        );
                      })}
                      {Array.from({ length: fotosPorFila - fila.length }, (_, indice) => (
                        <View key={indice} style={styles.celulaFoto} />
                      ))}
                    </View>
                  ))}
                </View>
              )}
            </View>

            {(perfil.telefone || perfil.email) && (
              <View style={styles.caixa}>
                <Text accessibilityRole="header" style={styles.titulo}>Contato</Text>
                {!!perfil.telefone && (
                  <Pressable accessibilityRole="link" style={styles.contato} onPress={() => abrirContato(`tel:${perfil.telefone}`)}>
                    <Feather name="phone" size={18} color={verde} />
                    <Text style={styles.link}>{perfil.telefone}</Text>
                  </Pressable>
                )}
                {!!perfil.email && (
                  <Pressable accessibilityRole="link" style={styles.contato}
                    onPress={() => abrirContato(`mailto:${encodeURIComponent(perfil.email ?? "").replace(/%40/g, "@")}`)}>
                    <Feather name="mail" size={18} color={verde} />
                    <Text style={styles.link}>{perfil.email}</Text>
                  </Pressable>
                )}
              </View>
            )}
            <View style={styles.caixa}>
              <Pressable accessibilityRole="button" style={styles.contato} disabled={bloqueando}
                onPress={() => setDenuncia({ id: perfil.id, foto: null })}>
                <Feather name="flag" size={18} color={verde} />
                <Text style={styles.link}>Denunciar profissional ou anúncio</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.contato} disabled={bloqueando} onPress={confirmarBloqueio}>
                <Feather name="slash" size={18} color={verde} />
                <Text style={styles.link}>{bloqueando ? "Bloqueando…" : "Bloquear profissional"}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.caixa}>
            <Text accessibilityLiveRegion="polite" style={styles.texto}>
              {erroPerfil ? "Não foi possível carregar o perfil." : "Este perfil profissional não está disponível."}
            </Text>
            {erroPerfil && (
              <Pressable accessibilityRole="button" onPress={() => setRevisao((atual) => atual + 1)}>
                <Text style={styles.link}>Tentar novamente</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      {denuncia && <DenunciaCatalogo id={denuncia.id} foto={denuncia.foto} fechar={() => setDenuncia(null)} />}
      {fotoAberta !== null && !denuncia && (
        <Modal visible animationType="fade" onRequestClose={() => setFotoAberta(null)}>
          <SafeAreaView style={styles.visualizador}>
            <StatusBar style="light" />
            <Pressable accessibilityRole="button" onPress={() => setFotoAberta(null)} style={styles.fechar}>
              <Feather name="x" size={24} color="#FFFFFF" />
              <Text style={styles.fecharTexto}>Fechar</Text>
            </Pressable>
            <FlatList
              data={fotos}
              keyExtractor={(foto) => foto.caminho}
              horizontal
              pagingEnabled
              initialScrollIndex={fotoAberta}
              getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <View style={{ width, flex: 1 }}>
                  <Image accessibilityLabel={`Foto ${index + 1} de ${fotos.length}`}
                    source={{ uri: item.url }} resizeMode="contain" style={{ width, flex: 1 }} />
                  <Pressable accessibilityRole="button" accessibilityLabel={`Denunciar foto ${index + 1}`}
                    style={styles.fechar} onPress={() => {
                      if (!perfil) return;
                      setFotoAberta(null);
                      setDenuncia({ id: perfil.id, foto: item.caminho });
                    }}>
                    <Feather name="flag" size={18} color="#FFFFFF" />
                    <Text style={styles.fecharTexto}>Denunciar foto</Text>
                  </Pressable>
                </View>
              )}
            />
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: creme 
  },
  content: { 
    width: "100%", 
    maxWidth: 620, 
    alignSelf: "center", 
    gap: 14, 
    paddingHorizontal: 20, 
    paddingTop: 6, 
    paddingBottom: 20 
  },
  voltar: { minHeight: 44, 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8, 
    alignSelf: "flex-start" 
  },
  identidade: { 
    alignItems: "center", 
    gap: 12, 
    paddingBottom: 12 
  },
  bordaLogo: { 
    borderWidth: 2, 
    borderColor: verde, 
    borderRadius: 999, 
    padding: 3 
  },
  identidadeTexto: { width: "100%", 
    alignItems: "center", 
    gap: 5 
  },
  nome: { color: verde, 
    fontSize: 24, 
    fontWeight: "800", 
    textAlign: "center" 
  },
  caixa: { 
    borderWidth: 1, 
    borderColor: "#D8CAB8", 
    borderRadius: 16, 
    backgroundColor: "#FFFFFF", 
    gap: 9, 
    padding: 16 
  },
  titulo: { 
    fontSize: 18, 
    fontWeight: "800", 
    color: verde 
  },
  texto: { 
    color: texto, 
    fontSize: 15, 
    lineHeight: 22 
  },
  linkLocalizacao: { 
    flex: 1, 
    lineHeight: 22, 
    textDecorationLine: "underline" 
  },
  link: { 
    color: verde, 
    fontWeight: "600", 
    flexShrink: 1, 
    fontSize: 15 
  },
  contato: { 
    minHeight: 44, 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8 
  },
  galeria: { 
    gap: 8 
  },
  filaFotos: { 
    flexDirection: "row", 
    gap: 8 
  },
  celulaFoto: { 
    flex: 1, 
    minWidth: 0 
  },
  miniatura: { 
    aspectRatio: 1, 
    borderRadius: 10, 
    overflow: "hidden", 
    backgroundColor: creme 
  },
  foto: { 
    width: "100%", 
    height: "100%" 
  },
  visualizador: { 
    flex: 1, 
    backgroundColor: "#131814" 
  },
  fechar: { 
    alignSelf: "flex-end", 
    padding: 14, 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 6 
  },
  fecharTexto: { 
    color: "#FFFFFF", 
    fontWeight: "600" 
  },
});
