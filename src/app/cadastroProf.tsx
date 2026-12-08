import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Link, router } from "expo-router";
import { useRef, useState } from "react";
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
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/button";
import { Input } from "../components/input";
import { supabase } from "../services/supabase";
import { versaoRegrasPublicacao } from "../services/moderacaoCatalogo";
import {
  JanelaPrivacidadeBrazaHub, VERSAO_AVISO_PRIVACIDADE,
} from "../components/PrivacidadeBrazaHub";
import { fotoDoSeletor, guardarMidiaDoCadastro, LIMITE_GALERIA, type FotoLocal } from "../services/midiaPerfil";
import VisualizadorImagem from "../components/visualizadorImagem";

import { opcoesDeArea, TODAS_AS_AREAS } from "../utils/filtrosCatalogo";
import { atendeRequisitosSenha, mensagemRequisitosSenha } from "../utils/requisitosSenha";

const listaAreasAtuacao = opcoesDeArea.filter((area) => area !== TODAS_AS_AREAS);
const mensagensCadastro: Record<string, string> = {
  email_address_not_authorized: "A ativação por e-mail está indisponível neste momento. Tente novamente mais tarde.",
  over_email_send_rate_limit: "O limite de envio de e-mails foi atingido. Aguarde antes de tentar novamente.",
  weak_password: "A senha não atende aos requisitos do cadastro. Escolha uma senha mais forte.",
};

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

export default function CadastroProf() {

  const [resultado, setResultado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const envioEmAndamento = useRef(false);
  const [avisoVisivel, setAvisoVisivel] = useState(false);
  const [fotoAberta, setFotoAberta] = useState<{
    uri: string;
    fotos: string[];
  } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [nome, setNome] = useState("");
  const [nomeEmpresa, setNomeEmpresa] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");

  const [rua, setRua] = useState("");
  const [cidade, setCidade] = useState("");
  const [postcode, setPostcode] = useState("");

  const [listaAreaAberta, setListaAreaAberta] = useState(false);

  const [areaDeAtuacao, setAreaDeAtuacao] = useState("");
  const [sobreMim, setSobreMim] = useState("");
  const [logo, setLogo] = useState<FotoLocal | null>(null);
  const [fotos, setFotos] = useState<FotoLocal[]>([]);
  const imageUri = logo?.uri ?? null;
  const galeriaImagens = fotos.map(({ uri }) => uri);
  const [siteUrl, setSiteUrl] = useState("");
  const [redesSociais, setRedesSociais] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

  async function pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], allowsEditing: true, base64: true, quality: 0.8,
      });
      if (!result.canceled) setLogo(fotoDoSeletor(result.assets[0]));
    } catch (erro) {
      Alert.alert("Logo indisponível", erro instanceof Error ? erro.message : "Escolha outra imagem.");
    }
  }

  async function pickGalleryImages() {
    const vagas = LIMITE_GALERIA - fotos.length;
    if (vagas <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], allowsMultipleSelection: true,
        selectionLimit: vagas, base64: true, quality: 0.8,
      });
      if (result.canceled) return;
      const selecionadas = result.assets.slice(0, vagas).map(fotoDoSeletor);
      setFotos((atuais) => {
        const unicas = new Map(atuais.map((foto) => [foto.uri, foto]));
        selecionadas.forEach((foto) => unicas.set(foto.uri, foto));
        return [...unicas.values()].slice(0, LIMITE_GALERIA);
      });
    } catch (erro) {
      Alert.alert("Fotos indisponíveis", erro instanceof Error ? erro.message : "Escolha outras imagens.");
    }
  }

  function telefonePublico() {
    const digitos = telefone.replace(/\D/g, "");
    if (!digitos) return "";
    return telefone.trim().startsWith("+44") ? `+${digitos}` : `+44${digitos.replace(/^0/, "")}`;
  }

  function handleSignUp() {
    if (envioEmAndamento.current || resultado) return;

    if (!nome.trim() || !email.trim() || !password.trim()) {
      return Alert.alert("Campo obrigatório", "Preencha nome, e-mail e senha.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return Alert.alert("E-mail inválido", "Confira o e-mail informado.");
    }
    if (!/^[+][1-9]\d{6,14}$/.test(telefonePublico())) {
      return Alert.alert("Telefone necessário", "Informe um telefone válido para que os clientes possam entrar em contato.");
    }
    if (!rua.trim()) {
      return Alert.alert("Campo obrigatório", "Preencha a rua e o número.");
    }
    if (!cidade.trim()) {
      return Alert.alert("Campo obrigatório", "Preencha a cidade.");
    }
    if (!postcode.trim()) {
      return Alert.alert("Campo obrigatório", "Preencha o código postal.");
    }
    if (!areaDeAtuacao) {
      return Alert.alert("Campo obrigatório", "Escolha uma área de atuação.");
    }
    if (!atendeRequisitosSenha(password)) {
      return Alert.alert("Requisitos da senha", mensagemRequisitosSenha);
    }
    if (password !== confirmPassword) {
      return Alert.alert("Confira a senha", "As senhas não coincidem.");
    }
    Keyboard.dismiss();
    setAvisoVisivel(true);
  }

  function cancelarCadastro() {
    setAvisoVisivel(false);
    router.replace("/");
  }

  async function continuarCadastro() {
    if (!avisoVisivel || envioEmAndamento.current) return;
    if (!supabase) {
      Alert.alert("Configuração necessária", "Configure a conexão com o Supabase no arquivo .env e reinicie o Expo.");
      return;
    }

    envioEmAndamento.current = true;
    setEnviando(true);
    setAvisoVisivel(false);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            aviso_privacidade_versao: VERSAO_AVISO_PRIVACIDADE,
            regras_publicacao_versao: versaoRegrasPublicacao,
            perfil_profissional: {
              nome: nome.trim(),
              nome_empresa: nomeEmpresa.trim(),
              telefone: telefonePublico(),
              rua: rua.trim(),
              cidade: cidade.trim(),
              postcode: postcode.trim().toUpperCase(),
              area_atuacao: areaDeAtuacao,
              sobre_mim: sobreMim.trim(),
              site_url: siteUrl.trim(),
              redes_sociais: redesSociais.trim(),
            },
          },
        },
      });

      if (error) {
        const mensagem = mensagensCadastro[error.code ?? ""] ?? "Confira os dados e tente novamente.";
        Alert.alert("Não foi possível concluir o cadastro", mensagem);
        return;
      }

      if (data.user && data.user.identities?.length !== 0) {
        try {
          await guardarMidiaDoCadastro(data.user.id, logo, fotos, true);
        } catch {
          Alert.alert("Fotos não guardadas", "A conta foi cadastrada. Adicione as imagens em Editar perfil depois de entrar.");
        }
      }

      setPassword("");
      setConfirmPassword("");
      if (data.session) {
        router.replace("/(tabsProf)/perfilProf");
        return;
      }

      setResultado("Confira sua caixa de entrada para concluir o cadastro.");
    } catch {
      Alert.alert("Cadastro indisponível", "Verifique a conexão e tente novamente.");
    } finally {
      envioEmAndamento.current = false;
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFF8ED" }} edges={["top", "bottom"]}>
      <StatusBar style="dark" hidden={false} />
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
          <View style={styles.imageContainer}>
            <Image
              source={require("../assets/brazahub-logo.png")}
              style={styles.logoCadastro}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.title}>{"Anunciar meu serviço"}</Text>
          <Text style={styles.subtittle}>{"Preencha os dados do seu cadastro profissional."}</Text>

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

            <Input icon="mail" placeholder={"E-mail"} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={254} />

            <View style={{ width: "100%" }}>
              <Input
                leftComponent={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Preencher endereço com minha localização"
                    accessibilityState={{ busy: loadingLocation, disabled: loadingLocation }}
                    onPress={handleBuscarLocalizacao}
                    disabled={loadingLocation}
                    hitSlop={8}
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
                accessibilityLabel={"Escolha sua área de atuação"}
                accessibilityState={{ expanded: listaAreaAberta }}
                accessibilityValue={{ text: areaDeAtuacao }}
                onPress={() => {
                  Keyboard.dismiss();
                  setListaAreaAberta((aberta) => !aberta);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  height: 54,
                  backgroundColor: "#f8fafc",
                  borderRadius: 12,
                  borderWidth: 1,
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderColor: "#986E3E",
                  paddingHorizontal: 14,
                }}
                >
                <Feather
                  name="tool"
                  size={22}
                  color="#17463B"
                  style={{ marginRight: 10 }}
                />

                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: 16,
                    color: areaDeAtuacao ? "#222739" : "#94a3b8",
                  }}
                >
                  {areaDeAtuacao || "Escolha sua área de atuação"}
                </Text>

                <Feather
                  name={listaAreaAberta ? "chevron-up" : "chevron-down"}
                  size={20}
                  color="#64748b"
                />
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
              <Input
                icon="align-left"
                placeholder={"Descreva seu serviço"}
                value={sobreMim}
                onChangeText={setSobreMim}
                maxLength={3000}
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.uploadContainer}>
              <View style={styles.uploadLabelRow}>
                <Feather name="upload" size={20} color="#585860" style={{ marginRight: 8 }} />
                <Text style={styles.uploadText}>
                  {imageUri ? "Logo selecionado" : "Enviar logo"}
                </Text>
              </View>
              <Pressable style={styles.uploadButton} onPress={pickImage}>
                <Text style={styles.uploadButtonText}>
                  {imageUri ? "Alterar" : "Selecionar"}
                </Text>
              </Pressable>
            </View>

            {imageUri && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ampliar logo"
                onPress={() => setFotoAberta({ uri: imageUri, fotos: [imageUri] })}
                style={styles.logoMiniatura}
              >
                <Image source={{ uri: imageUri }} style={styles.miniatureImage} />
              </Pressable>
            )}

            <View style={styles.gallerySection}>
              <View style={styles.uploadLabelRow}>
                <Feather name="image" size={20} color="#585860" style={{ marginRight: 8 }} />
                <Text style={styles.uploadText}>Galeria pública de trabalhos (opcional)</Text>
              </View>

              <Text style={styles.galleryNotice}>Quem abrir seu perfil poderá ver as fotos adicionadas aqui.</Text>

              <Pressable style={styles.galleryButton} disabled={fotos.length >= LIMITE_GALERIA} onPress={pickGalleryImages}>
                <Text style={styles.galleryButtonText}>Selecionar fotos ({fotos.length}/{LIMITE_GALERIA})</Text>
              </Pressable>

              {galeriaImagens.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.miniaturesContainer}>
                  {galeriaImagens.map((uri, idx) => (
                    <Pressable
                      key={`${idx}-${uri}`}
                      onLongPress={() => setFotos((atuais) => atuais.filter((foto) => foto.uri !== uri))}
                      accessibilityRole="button"
                      accessibilityLabel={`Ampliar foto ${idx + 1}`}
                      onPress={() => setFotoAberta({ uri, fotos: galeriaImagens })}
                    >
                      <Image source={{ uri }} style={styles.miniatureImage} />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            <Input icon="link" placeholder={"URL do site"} onChangeText={setSiteUrl} value={siteUrl} autoCapitalize="none" />
            <Input icon="hash" placeholder={"Redes sociais"} onChangeText={setRedesSociais} value={redesSociais} autoCapitalize="none" />

            <Input icon="lock" placeholder={"Crie uma senha"} secureTextEntry onChangeText={setPassword} value={password} autoCapitalize="none" />
            <Text style={styles.passwordHint}>{mensagemRequisitosSenha}</Text>
            <Input icon="lock" placeholder={"Confirme a senha"} secureTextEntry onChangeText={setConfirmPassword} value={confirmPassword} autoCapitalize="none" />

            {resultado ? (
              <Text accessibilityLiveRegion="polite" style={styles.statusCadastro}>{resultado}</Text>
            ) : enviando ? (
              <ActivityIndicator accessibilityLabel="Enviando cadastro" color="#17463B" />
            ) : (
              <Button label="Criar conta" onPress={handleSignUp} style={styles.submit} />
            )}
          </View>

          <Text style={styles.footerText}>
            {"Já tem conta?"}{" "}
            <Link href="/login" style={styles.footerLink}>
              {"Entre aqui."}
            </Link>
          </Text>
        </ScrollView>

      </KeyboardAvoidingView>
      {avisoVisivel && (
        <JanelaPrivacidadeBrazaHub
          fechar={cancelarCadastro}
          confirmar={continuarCadastro}
        />
      )}
      {fotoAberta && (
        <VisualizadorImagem
          visivel
          imagemUrl={fotoAberta.uri}
          imagens={fotoAberta.fotos}
          aoFechar={() => setFotoAberta(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  passwordHint: {
    color: "#46534D",
    fontSize: 13,
    lineHeight: 18,
  },
  galleryNotice: { 
    color: "#46534D", 
    fontSize: 13, 
    lineHeight: 18 
  },
  scrollContainer: {
    padding: 32,
    backgroundColor: "#FFF8ED",
    flexGrow: 1,
    paddingBottom: 50,
  },
  logoCadastro: {
    width: 136,
    height: 102,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 14,
  },
  imageContainer: {
    alignItems: "center",
    justifyContent: "flex-start",
  },
  title: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    marginTop: 15,
    marginBottom: 12,
  },
  subtittle: {
    textAlign: "center",
    fontSize: 16,
    marginBottom: 10,
  },
  statusCadastro: { 
    color: "#263630", 
    textAlign: "center" 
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
    marginLeft: 4,
    marginRight: 4,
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
  textAreaContainer: {
    borderColor: "#17463B",
    borderRadius: 8,
  },
  uploadContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  uploadLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  uploadText: {
    fontSize: 15,
    color: "#222739",
  },
  uploadButton: {
    borderWidth: 1,
    borderColor: "#17463B",
    paddingVertical: 8,
    paddingHorizontal: 23,
    borderRadius: 4,
    backgroundColor: "#fff",
  },
  uploadButtonText: {
    color: "#17463B",
    fontWeight: "600",
    fontSize: 14,
  },
  gallerySection: {
    marginTop: 8,
    gap: 10,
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
  miniaturesContainer: {
    flexDirection: "row",
    marginTop: 8,
    gap: 8,
  },
  logoMiniatura: { 
    alignSelf: "flex-start" 
  },
  miniatureImage: {
    width: 60,
    height: 60,
    borderRadius: 6,
    marginRight: 8,
    backgroundColor: "#cbd5e1",
  },
  footerText: {
    textAlign: "center",
    marginTop: 24,
    color: "#585860",
  },
  footerLink: {
    color: "#222739",
    fontWeight: "500",
  },
});