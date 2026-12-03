import { Feather } from "@expo/vector-icons";
import { router, Tabs, Redirect, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../../services/supabase";
import { carregarMidia, sincronizarMidiaDoCadastro } from "../../services/midiaPerfil";

interface DadosPerfil {
  nomeEmpresa: string;
  areaDeAtuacao: string;
  cidade: string;
  rua: string;
  postcode: string;
  email: string;
  sobreMim: string;
  telefone: string;
  siteUrl: string;
  redesSociais: string;
  logoUrl: string;
  galeria: { id: string; url: string }[];
}

interface MeuPerfilProps {
  perfil?: DadosPerfil;
  totalVisitas?: number | null;
  mensagemFotos?: string;
}

const colors = {
  creme: "#FFF8ED",
  verde: "#17463B",
  dourado: "#F2B544",
  texto: "#263630",
  branco: "#FFFFFF",
  borda: "#E2D6C4",
};

const formatarNumero = new Intl.NumberFormat("pt-BR");
const fotosPorFila = 3;

function linkWeb(valor: string, social = false) {
  const texto = valor.trim();
  if (social && /^@[a-z\d_.]{1,30}$/i.test(texto)) {
    return `https://www.instagram.com/${texto.slice(1)}/`;
  }
  if (!/^https?:\/\//i.test(texto) && !/^[\w.-]+\.[a-z]{2,}(?:[/?#]|$)/i.test(texto)) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
    if (url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

function abrirLink(link: string) {
  void Linking.openURL(link).catch(() => {
    Alert.alert("Link indisponível", "Não foi possível abrir esse contato.");
  });
}

export function MeuPerfil({ perfil, totalVisitas = null, mensagemFotos }: MeuPerfilProps) {
  const [visualizacao, setVisualizacao] = useState<{
    imagens: { id: string; url: string }[];
    indiceInicial: number;
  } | null>(null);
  const [saindo, setSaindo] = useState(false);
  const galeria = perfil?.galeria ?? [];
  const filas = Array.from({ length: Math.ceil(galeria.length / fotosPorFila) },
    (_, indice) => galeria.slice(indice * fotosPorFila, (indice + 1) * fotosPorFila));
  const logoUrl = perfil?.logoUrl;
  const telefone = perfil?.telefone.trim() ?? "";
  const email = perfil?.email.trim() ?? "";
  const site = perfil?.siteUrl.trim() ?? "";
  const redesSociais = perfil?.redesSociais.trim() ?? "";
  const contatos = [
    { label: "Endereço", valor: [perfil?.rua, perfil?.cidade, perfil?.postcode].filter(Boolean).join(", ") },
    { label: "Telefone", valor: telefone, link: telefone ? `tel:${telefone.replace(/[^+\d]/g, "")}` : undefined },
    { label: "E-mail", valor: email, link: email ? `mailto:${email}` : undefined },
    { label: "Site", valor: site, link: linkWeb(site) },
    { label: "Redes sociais", valor: redesSociais, link: linkWeb(redesSociais, true) },
  ];

  async function sair() {
    if (!supabase || saindo) return;
    setSaindo(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      Alert.alert("Não foi possível encerrar a sessão", "Tente novamente.");
    } finally {
      setSaindo(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>Meu perfil</Text>
            <Text style={styles.detail}>Gerencie seu anúncio.</Text>
          </View>
          <Image
            source={require("../../assets/brazahub-logo.png")}
            style={styles.brand}
            resizeMode="contain"
            accessible
            accessibilityLabel="BrazaHub"
          />
        </View>

        <View style={styles.profileCard}>
          <View style={styles.identity}>
            {logoUrl ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ampliar logo"
                onPress={() => setVisualizacao({ imagens: [{ id: "logo", url: logoUrl }], indiceInicial: 0 })}
              >
                <Image source={{ uri: logoUrl }} style={styles.avatar} />
              </Pressable>
            ) : (
              <View style={[styles.avatar, styles.avatarVazio]}>
                <Feather name="briefcase" size={25} color={colors.creme} />
              </View>
            )}
            <View style={styles.identityText}>
              <Text style={styles.name}>{perfil?.nomeEmpresa || "Seu negócio"}</Text>
              {perfil?.areaDeAtuacao && <Text style={[styles.detail, styles.centralizado]}>{perfil.areaDeAtuacao}</Text>}
              {perfil?.cidade && (
                <View style={styles.city}>
                  <Feather name="map-pin" size={15} color={colors.verde} />
                  <Text style={[styles.detail, styles.centralizado, styles.cityText]}>{perfil.cidade}</Text>
                </View>
              )}
              {!perfil && <Text style={[styles.detail, styles.centralizado]}>Dados do anúncio aguardando conexão.</Text>}
            </View>
          </View>
        </View>

        <View style={styles.stats}>
          <Feather name="eye" size={16} color={colors.verde} />
          <Text style={styles.statsTitle}>Visitas ao perfil</Text>
          <Text style={styles.statsDetail}>
            {totalVisitas === null ? "Indisponível" : formatarNumero.format(totalVisitas)}
          </Text>
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Sobre o serviço</Text>
          <Text style={styles.detail}>{perfil?.sobreMim || "Ainda sem descrição."}</Text>
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Contatos</Text>
          {contatos.map(({ label, valor, link }) => (
            <View key={label} style={styles.contact}>
              <Text style={styles.contactLabel}>{label}</Text>
              {link ? (
                <Text accessibilityRole="link" onPress={() => abrirLink(link)} style={styles.link}>
                  {valor}
                </Text>
              ) : (
                <Text selectable style={styles.detail}>{valor || "Não informado"}</Text>
              )}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Galeria de trabalhos</Text>
          {mensagemFotos ? <Text style={styles.detail}>{mensagemFotos}</Text> : null}
          {galeria.length > 0 ? (
            <View style={styles.gallery}>
              {filas.map((fila, indiceFila) => (
                <View key={fila[0].id} style={styles.galleryRow}>
                  {fila.map((foto, indiceColuna) => {
                    const indice = indiceFila * fotosPorFila + indiceColuna;
                    return (
                      <Pressable
                        key={foto.id}
                        style={styles.galleryCell}
                        accessibilityRole="button"
                        accessibilityLabel={`Ampliar foto ${indice + 1} de ${galeria.length}`}
                        onPress={() => setVisualizacao({ imagens: galeria, indiceInicial: indice })}
                      >
                        <Image source={{ uri: foto.url }} style={styles.thumbnail} resizeMode="cover" />
                      </Pressable>
                    );
                  })}
                  {Array.from({ length: fotosPorFila - fila.length }, (_, indice) => (
                    <View key={`espaco-${indice}`} style={styles.galleryCell} />
                  ))}
                </View>
              ))}
            </View>
          ) : <Text style={styles.detail}>Ainda sem fotos na galeria.</Text>}
        </View>
        <View style={styles.acoes}>
          <Pressable accessibilityRole="button" onPress={() => router.push("/(tabsProf)/editarPerfilProf")} style={[styles.edit, styles.acaoPerfil]}>
            <Feather name="edit-2" size={15} color={colors.verde} />
            <Text style={styles.editText}>Editar perfil</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={saindo} onPress={sair} style={[styles.edit, styles.acaoPerfil]}>
            <Feather name="log-out" size={15} color={colors.verde} />
            <Text style={styles.editText}>{saindo ? "Saindo…" : "Encerrar sessão"}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {visualizacao && (
        <VisualizacaoFotos
          imagens={visualizacao.imagens}
          indiceInicial={visualizacao.indiceInicial}
          fechar={() => setVisualizacao(null)}
        />
      )}
    </SafeAreaView>
  );
}

function VisualizacaoFotos({ imagens, indiceInicial, fechar }: {
  imagens: { id: string; url: string }[];
  indiceInicial: number;
  fechar: () => void;
}) {
  const { width } = useWindowDimensions();
  const [indice, setIndice] = useState(indiceInicial);

  return (
    <Modal visible animationType="fade" onRequestClose={fechar}>
      <SafeAreaView style={styles.photoModal}>
        <StatusBar style="light" />
        <View style={styles.photoHeader}>
          {imagens.length > 1 ? (
            <Text accessibilityLiveRegion="polite" style={styles.photoCount}>
              {indice + 1} / {imagens.length}
            </Text>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Fechar foto" onPress={fechar} style={styles.close}>
            <Feather name="x" size={25} color={colors.branco} />
          </Pressable>
        </View>
        <FlatList
          key={width}
          data={imagens}
          keyExtractor={({ id }) => id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={indice}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={({ nativeEvent }) => {
            const pagina = Math.round(nativeEvent.contentOffset.x / width);
            setIndice(Math.max(0, Math.min(pagina, imagens.length - 1)));
          }}
          style={styles.photoPages}
          renderItem={({ item, index }) => (
            <View style={[styles.photoPage, { width }]}>
              <Image
                source={{ uri: item.url }}
                style={styles.fullPhoto}
                resizeMode="contain"
                accessible
                accessibilityLabel={imagens.length === 1 ? "Imagem ampliada" : `Foto ${index + 1} de ${imagens.length}`}
              />
            </View>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

export default function PerfilProf() {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) {
      setSessao(null);
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, sessaoAtual) => {
      setSessao(sessaoAtual);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (sessao === null) return <Redirect href="/login" />;
  if (sessao === undefined) return <ActivityIndicator style={styles.screen} color={colors.verde} />;

  return <PerfilConectado key={sessao.user.id} usuarioId={sessao.user.id} email={sessao.user.email ?? ""} />;
}

function PerfilConectado({ usuarioId, email }: { usuarioId: string; email: string }) {
  const [perfil, setPerfil] = useState<DadosPerfil>();
  const [totalVisitas, setTotalVisitas] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [mensagemFotos, setMensagemFotos] = useState("");
  const [revisao, setRevisao] = useState(0);
  const [saindo, setSaindo] = useState(false);

  async function voltarAoLogin() {
    if (!supabase || saindo) return;
    setSaindo(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      Alert.alert("Não foi possível encerrar a sessão", "Tente novamente.");
    } finally {
      setSaindo(false);
    }
  }

  useFocusEffect(useCallback(() => {
    const assinatura = BackHandler.addEventListener("hardwareBackPress", () => {
      router.dismissTo({ pathname: "/", params: { origem: "perfil" } });
      return true;
    });
    return () => assinatura.remove();
  }, []));

  useFocusEffect(useCallback(() => {
    let ativo = true;
    const cliente = supabase;
    if (!cliente) return;
    async function carregar(cliente: NonNullable<typeof supabase>) {
      setMensagem("");
      setMensagemFotos("");
      try {
        const { data, error, status } = await cliente.from("profissionais")
          .select("nome,nome_empresa,area_atuacao,rua,cidade,postcode,sobre_mim,telefone,site_url,redes_sociais,total_dispositivos")
          .eq("id", usuarioId).maybeSingle();
        if (!ativo) return;
        if (!data && (!error || status === 401)) {
          const { data: usuarioAutenticado, error: erroSessao } = await cliente.auth.getUser();
          if (!ativo) return;

          const sessaoInvalida = erroSessao
            ? erroSessao.name === "AuthSessionMissingError" ||
            erroSessao.code === "session_not_found" || erroSessao.code === "user_not_found"
            : !usuarioAutenticado.user;
          if (sessaoInvalida) {
            // Evita encerrar outra conta se o login mudou durante a consulta.
            const { data: sessaoAtual, error: erroLocal } = await cliente.auth.getSession();
            if (!ativo) return;
            if (erroLocal) throw erroLocal;
            if (sessaoAtual.session?.user.id === usuarioId) {
              const { error: erroSaida } = await cliente.auth.signOut({ scope: "local" });
              if (erroSaida) throw erroSaida;
            }
            return;
          }
          if (erroSessao) throw erroSessao;
          if (usuarioAutenticado.user?.id !== usuarioId) return;
        }
        if (error) throw error;
        if (!data) {
          setMensagem("Seu cadastro profissional não foi encontrado.");
          return;
        }
        setTotalVisitas(data.total_dispositivos);
        setPerfil((anterior) => ({
          nomeEmpresa: data.nome_empresa || data.nome, areaDeAtuacao: data.area_atuacao, rua: data.rua,
          cidade: data.cidade, postcode: data.postcode, email, sobreMim: data.sobre_mim ?? "",
          telefone: data.telefone ?? "", siteUrl: data.site_url ?? "", redesSociais: data.redes_sociais ?? "",
          logoUrl: anterior?.logoUrl ?? "", galeria: anterior?.galeria ?? [],
        }));
        try {
          await sincronizarMidiaDoCadastro(usuarioId);
        } catch {
          if (ativo) setMensagemFotos("O envio das fotos do cadastro ficou pendente. Volte ao perfil para tentar de novo.");
        }

        try {
          const midia = await carregarMidia(usuarioId);
          if (!ativo) return;
          setPerfil((atual) => atual && ({
            ...atual,
            logoUrl: midia.logo?.url ?? "",
            galeria: midia.galeria.map(({ caminho, url }) => ({ id: caminho, url })),
          }));
        } catch {
          if (ativo) setMensagemFotos("Não foi possível carregar as fotos.");
        }
      } catch {
        if (ativo) setMensagem("Não foi possível consultar o perfil. Tente novamente.");
      }
    }
    void carregar(cliente);
    return () => { ativo = false; };
  }, [email, revisao, usuarioId]));

  return (
    <>
      <Tabs.Screen options={{ tabBarStyle: { display: "none" } }} />
      {mensagem ? (
        <SafeAreaView style={styles.screen}>
          <StatusBar style="dark" />
          <View style={styles.content}>
            <Text accessibilityLiveRegion="polite" style={styles.detail}>{mensagem}</Text>
            <Pressable onPress={() => setRevisao((atual) => atual + 1)} style={styles.edit}>
              <Text style={styles.editText}>Tentar novamente</Text>
            </Pressable>
            <Pressable onPress={voltarAoLogin} disabled={saindo} style={styles.edit}>
              <Text style={styles.editText}>{saindo ? "Encerrando sessão…" : "Ir para o login"}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      ) : perfil ? (
        <MeuPerfil perfil={perfil} totalVisitas={totalVisitas} mensagemFotos={mensagemFotos} />
      ) : (
        <ActivityIndicator style={styles.screen} color={colors.verde} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.creme
  },
  content: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    padding: 24,
    gap: 16
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 3
  },
  heading: {
    flex: 1
  },
  title: {
    color: colors.verde,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 4
  },
  brand: {
    width: 72,
    height: 54
  },
  detail: {
    color: colors.texto,
    fontSize: 15,
    lineHeight: 21
  },
  profileCard: {
    backgroundColor: colors.branco,
    borderWidth: 1,
    borderColor: colors.borda,
    borderRadius: 16,
    padding: 16,
    gap: 15,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 3
  },
  centralizado: {
    textAlign: "center"
  },
  avatar: {
    width: 82,
    height: 82, borderRadius: 17
  },
  avatarVazio: {
    backgroundColor: colors.verde,
    alignItems: "center",
    justifyContent: "center"
  },
  name: {
    color: colors.verde,
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center"
  },
  city: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5
  },
  cityText: {
    flexShrink: 1
  },
  edit: {
    alignSelf: "flex-start",
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.verde,
    flexDirection: "row",
    gap: 8,
  },
  editText: {
    color: colors.verde,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "center"
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borda,
  },
  statsTitle: {
    color: colors.verde,
    fontSize: 13,
    fontWeight: "600",
    flex: 1
  },
  statsDetail: {
    color: colors.texto,
    fontSize: 12,
    flexShrink: 1
  },
  acoes: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "stretch",
    width: "100%",
    maxWidth: 360,
    gap: 10
  },
  acaoPerfil: {
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  link: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.verde,
    textDecorationLine: "underline"
  },
  section: {
    gap: 8,
    borderRadius: 16,
    borderColor: colors.borda,
    borderWidth: 1,
    backgroundColor: colors.branco,
    padding: 16,
  },
  sectionTitle: {
    color: colors.verde,
    fontSize: 18,
    fontWeight: "800"
  },
  contact: {
    gap: 2
  },
  contactLabel: {
    color: colors.verde,
    fontSize: 14,
    fontWeight: "700"
  },
  gallery: {
    gap: 8
  },
  galleryRow: {
    flexDirection: "row",
    gap: 8
  },
  galleryCell: {
    flex: 1,
    minWidth: 0
  },
  thumbnail: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: colors.creme
  },
  photoModal: {
    flex: 1,
    backgroundColor: colors.texto
  },
  photoHeader: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16
  },
  photoCount: {
    color: colors.branco,
    fontSize: 14
  },
  close: {
    marginLeft: "auto",
    padding: 14
  },
  photoPages: {
    flex: 1
  },
  photoPage: {
    height: "100%"
  },
  fullPhoto: {
    width: "100%",
    height: "100%"
  }
});
