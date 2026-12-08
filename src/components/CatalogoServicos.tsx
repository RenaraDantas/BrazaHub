import { listarBloqueados } from "../services/moderacaoCatalogo";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../services/supabase";
import LogoProfissional from "./LogoProfissional";
import { correspondeRegiao, identificarRegiao, normalizarRegiao, sugerirRegioes } from "../utils/regioesPorPostcode";
import { filtrarPrestadores, opcoesDeArea, TODAS_AS_AREAS,
  type FiltrosCatalogo,
  type PrestadorPublico,
} from "../utils/filtrosCatalogo";

const verde = "#17463B";
const creme = "#FFF8ED";
const texto = "#263630";
const borda = "#986E3E";
const branco = "#FFFFFF";
const tamanhoPagina = 100;

const opcoes = opcoesDeArea.map((area) => ({
  label: area,
  value: area === TODAS_AS_AREAS ? "" : area,
}));

const filtrosVazios: FiltrosCatalogo = { area: "", regiao: "" };
export default function CatalogoServicos({ mostrarAcoesProfissionais = false }: { mostrarAcoesProfissionais?: boolean }) {
  const { area = "", regiao = "" } = useLocalSearchParams<{
    area?: string;
    regiao?: string;
  }>();

  const [filtros, setFiltros] = useState<FiltrosCatalogo>({ area, regiao });
  const [prestadores, setPrestadores] = useState<PrestadorPublico[]>([]);
  const [bloqueados, setBloqueados] = useState(() => new Set<string>());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [revisao, setRevisao] = useState(0);

  useEffect(() => {
    setFiltros({ area, regiao });
  }, [area, regiao]);

  useFocusEffect(useCallback(() => {
    let ativo = true;
    const cliente = supabase;

    async function carregarPrestadores() {
      if (!cliente) {
        setErro(true);
        setCarregando(false);
        return;
      }
      setCarregando(true);
      setErro(false);
      try {
        const bloqueios = await listarBloqueados();
        if (!ativo) return;
        setBloqueados(new Set(bloqueios.map(({ id }) => id)));
        const registros: PrestadorPublico[] = [];
        let inicio = 0;
        while (ativo) {
          const { data: pagina, error } = await cliente.from("catalogo_profissionais")
            .select("id,nome_empresa,area_atuacao,cidade,zona_publica,prefixo_postcode")
            .order("nome_empresa").order("id").range(inicio, inicio + tamanhoPagina - 1);
          if (!ativo) return;
          if (error) throw error;
          registros.push(...pagina.map((item) => ({
            ...item, sobre_mim: null,
            prefixo_postcode: item.prefixo_postcode ?? "", logo_url: "", tipo_atendimento: null,
          })));
          if (pagina.length < tamanhoPagina) break;
          inicio += pagina.length;
        }
        if (ativo) setPrestadores(registros);
      } catch {
        if (ativo) {
          setErro(true);
          setPrestadores([]);
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregarPrestadores();
    return () => { ativo = false; };
  }, [revisao]));

  const naRegiao = prestadores.filter((anuncio) => !bloqueados.has(anuncio.id) && correspondeRegiao(filtros.regiao, anuncio));
  const sugestoesRegiao = sugerirRegioes(filtros.regiao).slice(0, 4);
  const porId = new Map(naRegiao.map((anuncio) => [anuncio.id, anuncio]));
  const resultados = filtrarPrestadores(naRegiao, { area: filtros.area, regiao: "" }).flatMap(({ id }) => {
    const anuncio = porId.get(id);
    return anuncio ? [anuncio] : [];
  });

  function buscar() {
    Keyboard.dismiss();
    if (erro) setRevisao((valor) => valor + 1);
  }

  function limparFiltros() {
    Keyboard.dismiss();
    setFiltros(filtrosVazios);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <FlatList
        data={resultados}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        refreshing={carregando && prestadores.length > 0}
        onRefresh={() => setRevisao((valor) => valor + 1)}
        ListHeaderComponent={
          <View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace("/");
              }}
              style={styles.back}
            >
              <Feather name="arrow-left" size={20} color={verde} />
              <Text style={styles.link}>Voltar</Text>
            </Pressable>

            <Image
              source={require("../assets/brazahub-logo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="BrazaHub"
            />
            <Text accessibilityRole="header" style={styles.title}>Buscar serviços</Text>

            <View style={styles.form}>
              <View style={styles.field}>
                <Feather name="map-pin" size={20} color={verde} />
                <TextInput
                  accessibilityLabel="Buscar por região ou cidade"
                  value={filtros.regiao}
                  onChangeText={(valor) => setFiltros((atual) => ({ ...atual, regiao: valor }))}
                  autoCapitalize="words"
                  placeholder="Região ou cidade"
                  placeholderTextColor={texto}
                  returnKeyType="search"
                  onSubmitEditing={buscar}
                  style={styles.input}
                />
              </View>

              {sugestoesRegiao.length > 0 && (
                <View style={styles.sugestoesRegiao}>
                  {sugestoesRegiao.map((nome) => (
                    <Pressable key={nome} accessibilityRole="button"
                      style={styles.sugestaoRegiao}
                      onPress={() => {
                        setFiltros((atual) => ({ ...atual, regiao: nome }));
                        buscar();
                      }}>
                      <Text style={styles.inputSugestao}>{nome}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Dropdown
                accessibilityLabel="Área de atuação"
                style={styles.dropdown}
                placeholderStyle={styles.dropdownText}
                selectedTextStyle={styles.dropdownText}
                renderLeftIcon={() => <Feather name="grid" size={20} color={verde} style={styles.dropdownIcon} />}
                data={opcoes}
                labelField="label"
                valueField="value"
                placeholder={TODAS_AS_AREAS}
                value={filtros.area || null}
                onChange={(item) => setFiltros((atual) => ({ ...atual, area: item.value }))}
                maxHeight={280}
              />

              <View style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  onPress={limparFiltros}
                  style={[styles.button, styles.halfButton, styles.outline]}
                >
                  <Text style={styles.buttonText}>Limpar filtros</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={buscar}
                  style={[styles.button, styles.halfButton, styles.primary]}
                >
                  <Feather name="search" size={18} color={branco} />
                  <Text style={[styles.buttonText, styles.primaryText]}>Buscar</Text>
                </Pressable>
              </View>
            </View>

            {mostrarAcoesProfissionais && (
              <View style={styles.professionalActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/cadastroProf")}
                  style={[styles.button, styles.outline]}
                >
                  <Feather name="briefcase" size={18} color={verde} />
                  <Text style={styles.buttonText}>Anunciar meu serviço</Text>
                </Pressable>
                <Pressable accessibilityRole="link" onPress={() => router.push("/login")} style={styles.login}>
                  <Text style={styles.link}>Já tenho conta</Text>
                </Pressable>
              </View>
            )}

            <Pressable accessibilityRole="link" onPress={() => router.push("/profissionaisBloqueados")} style={styles.login}>
              <Text style={styles.link}>Profissionais bloqueados</Text>
            </Pressable>
            <Text accessibilityRole="header" style={styles.resultsTitle}>Resultados</Text>
            {erro && (
              <Text accessibilityLiveRegion="polite" style={styles.notice}>
                Não foi possível carregar o catálogo. Toque em Buscar para tentar novamente.
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          carregando ? (
            <ActivityIndicator accessibilityLabel="Carregando profissionais" color={verde} />
          ) : !erro ? (
            <Text style={styles.notice}>
              {prestadores.length === 0 ? "Ainda não há anúncios publicados." : "Nenhum profissional encontrado para esses filtros."}
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const regiao = identificarRegiao(item);
          const cidade = item.cidade?.trim();
          const local = cidade && regiao && normalizarRegiao(cidade) !== normalizarRegiao(regiao)
            ? `${cidade} · ${regiao}`
            : cidade || regiao;
          const nome = item.nome_empresa || "Profissional";

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver perfil de ${nome}`}
              onPress={() => router.push({ pathname: "/profissional/[id]", params: { id: item.id } })}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <LogoProfissional id={item.id} />
              <View style={styles.cardBody}>
                <Text style={styles.name}>{nome}</Text>
                <Text style={styles.category}>{item.area_atuacao}</Text>
                {!!local && <Text style={styles.detail} numberOfLines={2}>{local}</Text>}
              </View>
              <Feather name="chevron-right" size={20} color={verde} />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sugestoesRegiao: { 
    borderWidth: 1, 
    borderColor: borda, 
    borderRadius: 12, 
    backgroundColor: branco 
  },
  sugestaoRegiao: { 
    minHeight: 44, 
    justifyContent: "center", 
    paddingHorizontal: 14 
  },
  inputSugestao: { 
    color: texto, 
    fontSize: 15 
  },
  screen: { flex: 1, 
    backgroundColor: creme 
  },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 520,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  back: { 
    marginTop: 12, 
    alignSelf: "flex-start", 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8, 
    minHeight: 44 
  },
  link: { color: verde, 
    fontSize: 16, 
    fontWeight: "600" 
  },
  logo: { 
    alignSelf: "center",
    width: 112,
    height: 87,
    marginBottom: 12
  },
  title: { 
    marginTop: 15, 
    color: verde, 
    fontSize: 28, 
    fontWeight: "800", 
    textAlign: "center" },
  form: { 
    gap: 12, 
    marginTop: 20 
  },
  field: {
    flexDirection: "row", 
    alignItems: "center", 
    gap: 10, 
    minHeight: 50,
    paddingHorizontal: 14, 
    borderWidth: 1, 
    borderColor: borda, 
    borderRadius: 12,
    backgroundColor: branco,
  },
  input: { 
    flex: 1, 
    color: texto, 
    minHeight: 44, 
    fontSize: 16 
  },
  dropdown: {
    minHeight: 50, 
    paddingHorizontal: 14, 
    borderWidth: 1, 
    borderColor: borda,
    borderRadius: 12, 
    backgroundColor: branco,
  },
  dropdownIcon: { 
    marginRight: 10 
  },
  dropdownText: { 
    color: texto, 
    fontSize: 16 
  },
  row: { 
    flexDirection: "row", 
    gap: 10 
  },
  button: {
    minHeight: 48, 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center",
    gap: 7, 
    paddingHorizontal: 9, 
    paddingVertical: 9, 
    borderRadius: 12,
  },
  halfButton: { 
    flex: 1 
  },
  outline: { 
    borderWidth: 1, 
    borderColor: verde 
  },
  primary: { 
    backgroundColor: verde 

  },
  buttonText: { 
    color: verde, 
    fontWeight: "700", 
    fontSize: 15, textAlign: "center", 
    flexShrink: 1 
  },
  primaryText: { 
    color: branco 
  },
  professionalActions: { 
    marginTop: 18 
  },
  login: { 
    alignSelf: "center", 
    justifyContent: "center", 
    minHeight: 44, 
    paddingHorizontal: 12 
  },
  resultsTitle: { 
    color: verde,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 18,
    marginBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#D8CAB8",
    paddingTop: 16
  },
  notice: {
    color: texto,
    fontSize: 15,
    marginBottom: 12
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    marginBottom: 10,
    borderColor: "#D8CAB8",
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: branco,
  },
  cardPressed: { 
    backgroundColor: "#F5EFE1" 
  },
  cardBody: { 
    flex: 1, 
    gap: 4 
  },
  name: { 
    color: verde, 
    fontWeight: "800", 
    fontSize: 17 
  },
  category: { 
    color: verde, 
    fontWeight: "600" 
  },
  detail: { 
    color: texto, 
    fontSize: 14 
  },
});
