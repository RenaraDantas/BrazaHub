import { JanelaPrivacidadeBrazaHub } from "../../components/PrivacidadeBrazaHub";
import { versaoRegrasPublicacao } from "../../services/moderacaoCatalogo";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Redirect, router, Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { decode } from "base64-arraybuffer";
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../components/button";
import { Input } from "../../components/input";
import { supabase } from "../../services/supabase";
import { carregarMidia, enviarFoto, enviarLogo, fotoDoSeletor, LIMITE_GALERIA, removerMidia, type FotoSalva, } from "../../services/midiaPerfil";

import { opcoesDeArea, TODAS_AS_AREAS } from "../../utils/filtrosCatalogo";

const listaAreasAtuacao = opcoesDeArea.filter((area) => area !== TODAS_AS_AREAS);
const fotosPorFila = 3;
const alturaMinimaDescricao = 112;

async function comPrazo<T>(operacao: Promise<T>, milissegundos: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operacao,
      new Promise<never>((_, rejeitar) => {
        timer = setTimeout(() => rejeitar(new Error("Tempo de espera esgotado")), milissegundos);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export default function EditarPerfilProf() {
  const [usuarioId, setUsuarioId] = useState<string | null | undefined>(undefined);
  const [aceitouRegras, setAceitouRegras] = useState(false);
  const registrandoAceite = useRef(false);

  useEffect(() => {
    if (!supabase) {
      setUsuarioId(null);
      return;
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setUsuarioId(sessao?.user.id ?? null);
      setAceitouRegras(sessao?.user.user_metadata.regras_publicacao_versao === versaoRegrasPublicacao);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function registrarAceite() {
    if (!supabase || registrandoAceite.current) return;
    registrandoAceite.current = true;
    try {
      const { error } = await supabase.auth.updateUser({ data: { regras_publicacao_versao: versaoRegrasPublicacao } });
      if (error) throw error;
      setAceitouRegras(true);
    } catch {
      Alert.alert("Não foi possível registrar o aceite", "Verifique a conexão e tente novamente.");
    } finally {
      registrandoAceite.current = false;
    }
  }

  if (usuarioId === null) return <Redirect href="/login" />;
  if (usuarioId === undefined) return <ActivityIndicator style={styles.carregando} color="#17463B" />;
  if (!aceitouRegras) {
    return <JanelaPrivacidadeBrazaHub somenteRegras confirmar={registrarAceite}
      fechar={() => router.navigate("/(tabsProf)/perfilProf")} />;
  }
  return <FormularioPerfil key={usuarioId} usuarioId={usuarioId} />;
}

function FormularioPerfil({ usuarioId }: { usuarioId: string }) {

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [nome, setNome] = useState("");
  const [nomeEmpresa, setNomeEmpresa] = useState("");
  const [telefone, setTelefone] = useState("");

  const [rua, setRua] = useState("");
  const [cidade, setCidade] = useState("");
  const [publicarTelefone, setPublicarTelefone] = useState(true);
  const [publicarEmail, setPublicarEmail] = useState(true);
  const [publicarEndereco, setPublicarEndereco] = useState(false);
  const [publicacaoAutomatica, setPublicacaoAutomatica] = useState(false);
  const [postcode, setPostcode] = useState("");

  const [listaAreaAberta, setListaAreaAberta] = useState(false);

  const [areaDeAtuacao, setAreaDeAtuacao] = useState("");
  const [sobreMim, setSobreMim] = useState("");
  const [alturaDescricao, setAlturaDescricao] = useState(alturaMinimaDescricao);
  const [logo, setLogo] = useState<FotoSalva | null>(null);
  const [galeria, setGaleria] = useState<FotoSalva[]>([]);
  const [carregandoPerfil, setCarregandoPerfil] = useState(true);
  const [erroPerfil, setErroPerfil] = useState("");
  const [erroMidia, setErroMidia] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const operacao = useRef(false);
  const imageUri = logo?.url;
  const [siteUrl, setSiteUrl] = useState("");
  const [redesSociais, setRedesSociais] = useState("");


  async function handleBuscarLocalizacao() {
    Keyboard.dismiss();
    setLoadingLocation(true);
    let etapa: "posicao" | "endereco" = "posicao";

    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (!permissao.granted) {
        if (permissao.canAskAgain) {
          Alert.alert("Permissão necessária", "Autorize a localização ou preencha o endereço manualmente.");
        } else {
          Alert.alert(
            "Permissão necessária",
            "Para usar o preenchimento automático, permita a localização nas configurações do aplicativo.",
            [
              { text: "Preencher manualmente", style: "cancel" },
              {
                text: "Abrir configurações",
                onPress: () => void Linking.openSettings().catch(() => {
                  Alert.alert("Abra os ajustes do celular", "Procure a permissão de localização do aplicativo.");
                }),
              },
            ],
          );
        }
        return;
      }

      if (!(await Location.hasServicesEnabledAsync())) {
        Alert.alert("Localização desativada", "Ative a localização do celular e toque novamente no ícone.");
        return;
      }

      const { coords } = await comPrazo(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        20000,
      );

      etapa = "endereco";
      const [endereco] = await comPrazo(
        Location.reverseGeocodeAsync({ latitude: coords.latitude, longitude: coords.longitude }),
        10000,
      );

      const ruaEncontrada = endereco?.street?.trim();
      const numero = endereco?.streetNumber?.trim();
      const cidadeEncontrada = endereco?.city?.trim() || endereco?.subregion?.trim() || endereco?.district?.trim();
      const codigoEncontrado = endereco?.postalCode?.trim().toUpperCase();

      if (!ruaEncontrada && !cidadeEncontrada && !codigoEncontrado) {
        Alert.alert("Endereço não encontrado", "O celular obteve a posição, mas não encontrou um endereço. Você pode digitá-lo manualmente.");
        return;
      }

      if (ruaEncontrada) setRua([numero, ruaEncontrada].filter(Boolean).join(", "));
      if (cidadeEncontrada) setCidade(cidadeEncontrada);
      if (codigoEncontrado) setPostcode(codigoEncontrado);

      if (!ruaEncontrada || !numero || !cidadeEncontrada || !codigoEncontrado) {
        Alert.alert("Confira o endereço", "Preenchemos os dados disponíveis. Revise os campos e complete o que faltar.");
      }
    } catch {
      if (etapa === "endereco") {
        Alert.alert("Endereço indisponível", "O celular obteve a posição, mas a consulta do endereço falhou. Tente novamente ou preencha manualmente.");
      } else {
        Alert.alert("Posição indisponível", "Confira se a localização precisa está permitida e tente novamente. Você também pode preencher o endereço manualmente.");
      }
    } finally {
      setLoadingLocation(false);
    }
  }

  useEffect(() => {
    const cliente = supabase;
    if (!cliente) return;
    let ativo = true;
    async function carregar() {
      if (!cliente) return;
      try {
        const { data, error } = await cliente.from("profissionais")
          .select("nome,nome_empresa,telefone,rua,cidade,postcode,area_atuacao,sobre_mim,site_url,redes_sociais,aviso_versao,publicar_endereco,publicar_telefone,publicar_email")
          .eq("id", usuarioId).single();
        if (error) throw error;
        if (!ativo) return;
        setNome(data.nome);
        setNomeEmpresa(data.nome_empresa ?? "");
        setTelefone((data.telefone ?? "").replace(/^\+44\s*/, ""));
        setRua(data.rua);
        setCidade(data.cidade);
        setPublicarEndereco(data.publicar_endereco);
        setPublicarTelefone(data.publicar_telefone);
        setPublicarEmail(data.publicar_email);
        setPublicacaoAutomatica(["2026-12-02.v2", "2026-12-02.v3"].includes(data.aviso_versao ?? ""));
        setPostcode(data.postcode);
        setAreaDeAtuacao(data.area_atuacao);
        setSobreMim(data.sobre_mim ?? "");
        setSiteUrl(data.site_url ?? "");
        setRedesSociais(data.redes_sociais ?? "");
        try {
          const midia = await carregarMidia(usuarioId);
          if (!ativo) return;
          setLogo(midia.logo);
          setGaleria(midia.galeria);
        } catch {
          if (ativo) setErroMidia(true);
        }
      } catch {
        if (ativo) setErroPerfil("Não foi possível carregar o perfil. Volte e tente novamente.");
      } finally {
        if (ativo) setCarregandoPerfil(false);
      }
    }
    void carregar();
    return () => { ativo = false; };
  }, [usuarioId]);

  async function atualizarFotos(acao?: () => Promise<void>) {
    if (operacao.current) return;
    operacao.current = true;
    setOcupado(true);
    try {
      await acao?.();
    } catch (erro) {
      Alert.alert("Envio ou remoção incompletos", erro instanceof Error ? erro.message : "Confira as fotos que foram guardadas e tente novamente.");
    } finally {
      try {
        const midia = await carregarMidia(usuarioId);
        setLogo(midia.logo);
        setGaleria(midia.galeria);
        setErroMidia(false);
      } catch {
        setErroMidia(true);
      }
      operacao.current = false;
      setOcupado(false);
    }
  }

  function selecionarFotos(tipo: "logo" | "galeria") {
    const vagas = LIMITE_GALERIA - galeria.length;
    if (tipo === "galeria" && vagas <= 0) return;
    void atualizarFotos(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], base64: true, quality: 0.8,
        ...(tipo === "logo" ? { allowsEditing: true }
          : { allowsMultipleSelection: true, selectionLimit: vagas }),
      });
      if (result.canceled) return;
      const fotos = result.assets.slice(0, tipo === "logo" ? 1 : vagas).map(fotoDoSeletor);
      for (const foto of fotos) {
        const bytes = decode(foto.base64);
        if (tipo === "logo") await enviarLogo(usuarioId, bytes);
        else await enviarFoto(usuarioId, bytes, true);
      }
    });
  }

  function confirmarRemocao(foto: FotoSalva, titulo: string) {
    Alert.alert(titulo, "A imagem será removida do seu perfil.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Remover", style: "destructive", onPress: () => void atualizarFotos(() => removerMidia(foto.caminho)) },
    ]);
  }

  async function salvarPerfil() {
    if (!supabase || operacao.current) return;
    if (!nome.trim() || !rua.trim() || !cidade.trim() || !postcode.trim() || !areaDeAtuacao) {
      Alert.alert("Complete o perfil", "Preencha nome, rua e número, cidade, código postal e área de atuação.");
      return;
    }

    const contato = telefone.trim();
    const digitos = contato.replace(/\D/g, "");
    const telefoneSalvo = digitos ? (contato.startsWith("+") ? `+${digitos}` : `+44${digitos.replace(/^0/, "")}`) : null;
    if (publicacaoAutomatica && (!telefoneSalvo || !/^[+][1-9]\d{6,14}$/.test(telefoneSalvo))) {
      Alert.alert("Telefone necessário", "Informe um telefone válido para seu anúncio.");
      return;
    }
    operacao.current = true;
    setOcupado(true);
    try {
      const { error } = await supabase.from("profissionais").update({
        nome: nome.trim(), nome_empresa: nomeEmpresa.trim() || null, telefone: telefoneSalvo,
        rua: rua.trim(), cidade: cidade.trim(), postcode: postcode.trim().toUpperCase(),
        area_atuacao: areaDeAtuacao, sobre_mim: sobreMim.trim() || null,
        publicar_endereco: publicarEndereco, publicar_telefone: publicarTelefone, publicar_email: publicarEmail,
        site_url: siteUrl.trim() || null, redes_sociais: redesSociais.trim() || null,
      }).eq("id", usuarioId).select("id").single();
      if (error) throw error;
      voltarAoPerfil();
    } catch {
      Alert.alert("Não foi possível guardar o perfil", "Tente novamente.");
    } finally {
      operacao.current = false;
      setOcupado(false);
    }
  }

  function voltarAoPerfil() {
    router.navigate("/(tabsProf)/perfilProf");
  }

  if (carregandoPerfil || erroPerfil) {
    return (
      <SafeAreaView style={styles.carregando}>
        <Tabs.Screen options={{ tabBarStyle: { display: "none" } }} />
        {erroPerfil ? (
          <View style={styles.scrollContainer}>
            <Text style={styles.textoErroPerfil}>{erroPerfil}</Text>
            <Pressable onPress={voltarAoPerfil}><Text style={styles.backText}>Voltar ao perfil</Text></Pressable>
          </View>
        ) : <ActivityIndicator style={styles.carregando} color="#17463B" />}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFF8ED" }} edges={["top", "bottom"]}>
      <Tabs.Screen options={{ tabBarStyle: { display: "none" } }} />
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: "padding", android: "height" })}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 20}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContainer]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            onPress={voltarAoPerfil}
            style={styles.back}
          >
            <Feather name="arrow-left" size={20} color="#17463B" />
            <Text style={styles.backText}>Voltar</Text>
          </Pressable>
          <View style={styles.imageContainer}>
            <View style={styles.logoFrame}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.logoCliente} resizeMode="contain" accessibilityLabel="Logo da empresa" />
              ) : (
                <View style={styles.logoVazio}>
                  <Feather name="briefcase" size={34} color="#17463B" />
                </View>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={logo ? "Alterar logo da empresa" : "Adicionar logo da empresa"}
                disabled={ocupado}
                onPress={() => selecionarFotos("logo")}
                style={[styles.acaoLogo, styles.alterarLogo]}
              >
                <Feather name={logo ? "edit-2" : "camera"} size={13} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <Text accessibilityRole="header" style={styles.title}>Editar perfil</Text>
          <Text style={styles.subtittle}>Atualize os seus dados profissionais.</Text>

          <View style={styles.form}>
            <Input icon="user" placeholder={"Nome completo"} value={nome} onChangeText={setNome} maxLength={120} />
            <Input icon="briefcase" placeholder={"Nome da empresa"} value={nomeEmpresa} onChangeText={setNomeEmpresa} maxLength={120} />

            <Input
              placeholder={"Telefone"}
              keyboardType="phone-pad"
              value={telefone}
              onChangeText={setTelefone}
              leftComponent={
                <View style={styles.countryPickerContainer}>
                  <Feather name="phone" size={22} color="#17463B" />
                  <Text style={styles.callingCodeText}>+44</Text>
                  <View style={styles.divider} />
                </View>
              }
            />

            <View style={{ width: "100%" }}>
              <Input
                leftComponent={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Preencher endereço com minha localização"
                    onPress={handleBuscarLocalizacao}
                    disabled={loadingLocation}
                    style={styles.iconeLocalizacao}
                  >
                    {loadingLocation ? (
                      <ActivityIndicator size="small" color="#17463B" />
                    ) : (
                      <Feather name="navigation" size={22} color="#17463B" />
                    )}
                  </Pressable>
                }
                placeholder={"Rua e número"}
                value={rua}
                onChangeText={setRua}
              />
            </View>

            <Input
              icon="map-pin"
              placeholder={"Cidade (ex.: London, Manchester)"}
              value={cidade}
              onChangeText={setCidade}
              maxLength={100}
            />

            <Input
              icon="map"
              placeholder={"Código postal (ex.: SW1A 2AA)"}
              value={postcode}
              onChangeText={setPostcode}
              autoCapitalize="characters"
            />

            <View style={{ width: "100%" }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Categoria do serviço"
                accessibilityState={{ expanded: listaAreaAberta }}
                accessibilityValue={areaDeAtuacao ? { text: areaDeAtuacao } : undefined}
                onPress={() => {
                  Keyboard.dismiss();
                  setListaAreaAberta((aberta) => !aberta);
                }}
              >
                <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
                  <Input
                    icon="tool"
                    placeholder="Área de atuação"
                    value={areaDeAtuacao}
                    editable={false}
                    style={styles.categoriaTexto}
                  />
                  <View style={styles.categoriaSeta}>
                    <Feather name={listaAreaAberta ? "chevron-up" : "chevron-down"} size={18} color="#17463B" />
                  </View>
                </View>
              </Pressable>

              {listaAreaAberta && (
                <View
                  style={[
                    styles.caixaListaInline,
                    { marginTop: 1, borderColor: "#17463B" },
                  ]}
                >
                  <ScrollView
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    style={{ maxHeight: 200 }}
                  >
                    {listaAreasAtuacao.map((area) => {
                      const selecionada = areaDeAtuacao === area;

                      return (
                        <Pressable
                          key={area}
                          accessibilityRole="button"
                          accessibilityState={{ selected: selecionada }}
                          style={[
                            styles.itemListaInline,
                            selecionada && styles.itemListaSelecionado,
                          ]}
                          onPress={() => {
                            setAreaDeAtuacao(area);
                            setListaAreaAberta(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.textoItemInline,
                              selecionada && styles.textoItemSelecionado,
                            ]}
                          >
                            {area}
                          </Text>

                          {selecionada && (
                            <Feather name="check" size={18} color="#17463B" />
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            <View style={styles.textAreaContainer}>
              <Feather name="align-left" size={21} color="#17463B" style={styles.descricaoIcone} />
              <TextInput
                accessibilityLabel="Descrição dos serviços"
                placeholder="Descreva seu serviço"
                placeholderTextColor="#94a3b8"
                value={sobreMim}
                onChangeText={setSobreMim}
                multiline
                maxLength={3000}
                scrollEnabled={false}
                textAlignVertical="top"
                onContentSizeChange={({ nativeEvent }) => {
                  setAlturaDescricao(Math.max(alturaMinimaDescricao, Math.ceil(nativeEvent.contentSize.height)));
                }}
                style={[styles.descricaoInput, { height: alturaDescricao }]}
              />
            </View>

            <View style={styles.gallerySection}>
              <View style={styles.tituloGaleria}>
                <Feather
                  name="image"
                  size={20}
                  color="#585860"
                  style={styles.iconeTituloGaleria}
                />
                <Text style={[styles.uploadText, styles.textoTituloGaleria]}>
                  Galeria de trabalhos
                </Text>
              </View>

              {erroMidia ? (
                <Pressable style={styles.galleryButton} disabled={ocupado} onPress={() => void atualizarFotos()}>
                  <Text style={styles.galleryButtonText}>Tentar carregar fotos novamente</Text>
                </Pressable>
              ) : null}
              <Pressable style={styles.galleryButton} disabled={ocupado || erroMidia || galeria.length >= LIMITE_GALERIA}
                onPress={() => selecionarFotos("galeria")}>
                <Text style={styles.galleryButtonText}>
                  {ocupado ? "Aguarde…" : `Adicionar fotos (${galeria.length}/${LIMITE_GALERIA})`}
                </Text>
              </Pressable>

              {galeria.length > 0 && (
                <GaleriaEmGrade
                  fotos={galeria}
                  ocupado={ocupado}
                  remover={(foto) => confirmarRemocao(foto, "Remover foto?")}
                />
              )}
            </View>

            <Input icon="link" placeholder={"URL do site"} onChangeText={setSiteUrl} value={siteUrl} autoCapitalize="none" />
            <Input icon="hash" placeholder={"Rede social (link ou @Instagram)"} onChangeText={setRedesSociais} value={redesSociais} autoCapitalize="none" />

            <View style={styles.visibilidadePublica}>
              <Text style={{ fontWeight: "700", marginTop: 5, fontSize: 15 }}>Visibilidade no perfil público</Text>
              <View style={styles.opcaoPublica}>
                <Text style={[styles.uploadText, styles.textoOpcaoPublica]}>Mostrar telefone</Text>
                <Switch accessibilityLabel="Mostrar telefone" value={publicarTelefone} onValueChange={setPublicarTelefone} />
              </View>
              <View style={styles.opcaoPublica}>
                <Text style={[styles.uploadText, styles.textoOpcaoPublica]}>Mostrar e-mail</Text>
                <Switch accessibilityLabel="Mostrar e-mail" value={publicarEmail} onValueChange={setPublicarEmail} />
              </View>
              <View style={styles.opcaoPublica}>
                <View style={styles.textoOpcaoPublica}>
                  <Text style={styles.uploadText}>Mostrar endereço completo</Text>
                </View>
                <Switch accessibilityLabel="Mostrar endereço completo" value={publicarEndereco} onValueChange={setPublicarEndereco} />
              </View>
            </View>

            {ocupado ? <ActivityIndicator color="#17463B" /> : (
              <Button label="Salvar alterações" onPress={salvarPerfil} style={styles.submit} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>

  );
}

function GaleriaEmGrade({ fotos, ocupado = false, remover }: {
  fotos: FotoSalva[];
  ocupado?: boolean;
  remover?: (foto: FotoSalva) => void;
}) {
  const filas = Array.from({ length: Math.ceil(fotos.length / fotosPorFila) },
    (_, indice) => fotos.slice(indice * fotosPorFila, (indice + 1) * fotosPorFila));

  return (
    <View style={styles.grade}>
      {filas.map((fila, indiceFila) => (
        <View key={fila[0].caminho} style={styles.filaFotos}>
          {fila.map((foto, indice) => (
            <View key={foto.caminho} style={styles.fotoItem}>
              <Image source={{ uri: foto.url }} style={styles.miniatureImage} resizeMode="cover" />
              {remover && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remover foto ${indiceFila * fotosPorFila + indice + 1}`}
                  disabled={ocupado}
                  onPress={() => remover(foto)}
                  hitSlop={6}
                  style={styles.removerFoto}
                >
                  <Feather name="x" size={15} color="#FFFFFF" />
                </Pressable>
              )}
            </View>
          ))}
          {Array.from({ length: fotosPorFila - fila.length }, (_, indice) => (
            <View key={`espaco-${indice}`} style={styles.fotoItem} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  galleryNotice: {
    color: "#46534D",
    fontSize: 13,
    lineHeight: 18
  },
  visibilidadePublica: {
    gap: 2,
    marginVertical: 2,
  },
  opcaoPublica: {
    flexDirection: "row",
    alignItems: "center",
    gap: 25,
  },
  textoOpcaoPublica: {
    flex: 1,
    gap: 4,
  },
  carregando: {
    flex: 1,
    backgroundColor: "#FFF8ED"
  },
  scrollContainer: {
    padding: 24,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: "#FFF8ED",
    flexGrow: 1,
    paddingBottom: 50,
  },
  imageContainer: { 
    alignItems: "center", 
    marginTop: 10, 
    marginBottom: 18 
  },
  logoFrame: {
    width: 116, 
    height: 116, 
    borderRadius: 22,
    borderWidth: 1, 
    borderColor: "#E2D6C4", 
    backgroundColor: "#FFFFFF",
  },
  logoCliente: { 
    width: "100%", 
    height: "100%", 
    borderRadius: 22 
  },
  logoVazio: { 
    flex: 1, 
    borderRadius: 22, 
    alignItems: "center", 
    justifyContent: "center", 
    backgroundColor: "#E9F2ED" 
  },
  acaoLogo: {
    position: "absolute",
    bottom: -7,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "#FFF8ED",
    alignItems: "center",
    justifyContent: "center",
  },
  alterarLogo: {
    width: 28,
    height: 28,
    right: -9,
    backgroundColor: "#516b65"
  },
  title: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 10,
  },
  subtittle: {
    textAlign: "center",
    fontSize: 16,
    marginBottom: 10,
  },
  submit: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: "#17463B",
    borderRadius: 10,
  },
  form: {
    marginTop: 5,
    gap: 15,
  },
  countryPickerContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconeLocalizacao: {
    width: 26,
    minHeight: 34,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  callingCodeText: {
    fontSize: 16,
    color: "#222739",
    fontWeight: "500",
    marginRight: 4,
    marginLeft: 4,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: "#ccc",
    marginLeft: 4,
    marginRight: 4,
  },
  caixaListaInline: {
    width: "100%",
    marginTop: 6,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    overflow: "hidden",
  },
  itemListaInline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
  },
  itemListaSelecionado: {
    backgroundColor: "#E9F2ED",
  },
  textoItemInline: {
    fontSize: 15,
    color: "#334155",
    fontWeight: "500",
  },
  textoItemSelecionado: {
    color: "#17463B",
    fontWeight: "700",
  },
  categoriaTexto: { 
    paddingRight: 30 
  },
  categoriaSeta: { 
    position: "absolute", 
    right: 12, 
    top: 0, 
    bottom: 0, 
    justifyContent: "center" 
  },
  textAreaContainer: {
    flexDirection: "row", 
    alignItems: "flex-start", 
    gap: 10, padding: 14,
    borderWidth: 1, 
    borderColor: "#986E3E", 
    borderRadius: 12, 
    backgroundColor: "#FFFFFF",
  },
  descricaoIcone: { 
    marginTop: 1 
  },
  descricaoInput: { 
    flex: 1, 
    fontSize: 16, 
    lineHeight: 23, 
    color: "#222739", 
    padding: 0 
  },
  uploadLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  uploadText: {
    marginTop: 5,
    fontSize: 15,
    color: "#222739",
  },
  gallerySection: {
    marginTop: 8,
    gap: 10,
  },
  tituloGaleria: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  iconeTituloGaleria: {
    alignSelf: "flex-start",
  },
  textoTituloGaleria: {
    textAlign: "center",
    fontWeight: "700",
    marginTop: 5,
    fontSize: 15,
    includeFontPadding: false,
  },
  galleryButton: {
    borderWidth: 1,
    borderColor: "#17463B",
    borderStyle: "dashed",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#E9F2ED",
  },
  galleryButtonText: {
    color: "#17463B",
    fontWeight: "600",
  },
  grade: { 
    gap: 8, 
    marginTop: 4 
  },
  filaFotos: { 
    flexDirection: "row", 
    gap: 8 
  },
  miniatureImage: {
    width: "100%",
    aspectRatio: 1, 
    borderRadius: 8, 
    backgroundColor: "#E9F2ED" 
  },
  back: {
    alignSelf: "flex-start",
    minHeight: 44,
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  backText: {
    color: "#17463B",
    fontWeight: "700"
  },
  fotoItem: {
    flex: 1,
    minWidth: 0
  },
  removerFoto: {
    position: "absolute",
    top: 5, right: 5,
    minWidth: 24,
    minHeight: 24,
    borderRadius: 12,
    backgroundColor: "#17463B",
    alignItems: "center",
    justifyContent: "center",
  },
  localNotice: {
    textAlign: "center",
    color: "#263630"
  },
  textoErroPerfil: {
    fontSize: 16,
    color: "#263630"
  }
});