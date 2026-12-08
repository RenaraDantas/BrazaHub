import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState, type ComponentRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import "../services/supabase";
import { atendeRequisitosSenha, mensagemRequisitosSenha } from "../utils/requisitosSenha";

const verde = "#17463B";
const creme = "#FFF8ED";
const texto = "#263630";
const borda = "#986E3E";
const branco = "#FFFFFF";
const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minimoCodigo = 6;
const maximoCodigo = 10;

export default function NovaSenha() {
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");

  const [mensagem, setMensagem] = useState("");
  const [emailSolicitado, setEmailSolicitado] = useState("");
  const [codigoValidado, setCodigoValidado] = useState(false);
  const [operacao, setOperacao] = useState<"enviar" | "redefinir" | null>(null);
  const processando = useRef(false);
  const rolagemRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [cliente] = useState(() => {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    return url && chave ? createClient(url, chave, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "brazahub-recuperacao",
      },
    }) : null;
  });

  function mostrarCampoEmFoco() {
    const campo = TextInput.State.currentlyFocusedInput();
    if (campo) {
      rolagemRef.current?.scrollResponderScrollNativeHandleToKeyboard(campo, 36, true);
    }
  }

  async function enviarCodigo() {
    if (processando.current || codigoValidado) return;
    const destinatario = email.trim().toLowerCase();
    if (!formatoEmail.test(destinatario)) {
      setErro("Digite o e-mail cadastrado.");
      return;
    }
    if (!cliente) {
      setErro("A conexão do BrazaHub está indisponível. Tente novamente mais tarde.");
      return;
    }

    processando.current = true;
    setOperacao("enviar");
    setErro("");
    setMensagem("");
    Keyboard.dismiss();

    try {
      const { error } = await cliente.auth.resetPasswordForEmail(destinatario);
      if (error && error.code !== "user_not_found") {
        setErro(error.status === 429
          ? "Aguarde um pouco antes de pedir outro código."
          : "Não foi possível solicitar o código agora. Tente novamente mais tarde.");
        return;
      }

      setEmailSolicitado(destinatario);
      setCodigo("");
      setMensagem("Se a conta estiver cadastrada, você receberá um código por e-mail.");
    } catch {
      setErro("Verifique a conexão e tente novamente.");
    } finally {
      processando.current = false;
      setOperacao(null);
    }
  }

  async function redefinirSenha() {
    if (processando.current || !cliente) return;
    const destinatario = email.trim().toLowerCase();
    if (emailSolicitado !== destinatario || !emailSolicitado) {
      setErro("Solicite um código para esse e-mail primeiro.");
      return;
    }
    if (!codigoValidado && (codigo.length < minimoCodigo || codigo.length > maximoCodigo)) {
      setErro("Informe o código numérico recebido por e-mail.");
      return;
    }
    if (!atendeRequisitosSenha(novaSenha)) {
      setErro(mensagemRequisitosSenha);
      return;
    }
    if (novaSenha !== confirmacao) {
      setErro("As senhas não coincidem.");
      return;
    }

    processando.current = true;
    setOperacao("redefinir");
    setErro("");
    setMensagem("");
    Keyboard.dismiss();

    try {
      if (!codigoValidado) {
        const { data, error } = await cliente.auth.verifyOtp({
          email: destinatario, token: codigo, type: "recovery",
        });
        if (error || !data.session) {
          setErro(error?.status === 429
            ? "Aguarde antes de tentar novamente."
            : "Código inválido ou expirado. Confira o e-mail ou solicite um novo código.");
          return;
        }
        setCodigoValidado(true);
        setCodigo("");
      }

      const { error } = await cliente.auth.updateUser({ password: novaSenha });
      if (error) {
        if (error.name === "AuthSessionMissingError" || error.code === "session_not_found" || error.status === 401) {
          setCodigoValidado(false);
          setEmailSolicitado("");
          setErro("A sessão de recuperação expirou. Solicite outro código.");
        } else if (error.code === "same_password") {
          setErro("Escolha uma senha diferente da atual.");
        } else if (error.code === "weak_password") {
          setErro("Use uma senha mais forte e tente novamente.");
        } else {
          setErro("Não foi possível salvar a nova senha. Tente novamente.");
        }
        return;
      }

      void cliente.auth.signOut({ scope: "local" }).catch(() => {});
      setNovaSenha("");
      setConfirmacao("");
      Alert.alert("Senha atualizada", "Agora entre com a nova senha.", [
        { text: "Voltar ao login", onPress: () => router.dismissTo("/login") },
      ], { cancelable: false });
    } catch {
      setErro("Verifique a conexão e tente novamente.");
    } finally {
      processando.current = false;
      setOperacao(null);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.select({ ios: "padding", android: "height" })}
      >
        <ScrollView
          ref={rolagemRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          onKeyboardDidShow={mostrarCampoEmFoco}
          onLayout={mostrarCampoEmFoco}
        >
          <View style={styles.content}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!processando.current) router.dismissTo("/login");
              }}
              style={styles.back}
            >
              <Feather name="arrow-left" size={20} color={verde} />
              <Text style={styles.link}>Voltar ao login</Text>
            </Pressable>

            <View style={styles.header}>
              <Image
                source={require("../assets/brazahub-logo.png")}
                style={styles.logo}
                resizeMode="contain"
                accessible
                accessibilityLabel="BrazaHub"
              />
              <Text accessibilityRole="header" style={styles.title}>Redefinir senha</Text>
              <Text style={styles.subtitle}>
                Solicite um código pelo e-mail da sua conta profissional.
              </Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>E-mail cadastrado</Text>
              <TextInput
                accessibilityLabel="E-mail cadastrado"
                onFocus={mostrarCampoEmFoco}
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!operacao && !codigoValidado}
                onChangeText={(valor) => {
                  setEmail(valor);
                  setEmailSolicitado("");
                  setCodigo("");
                  setErro("");
                  setMensagem("");
                }}
                returnKeyType="send"
                onSubmitEditing={enviarCodigo}
                style={styles.input}
                value={email}
              />
              <Pressable accessibilityRole="button" disabled={!!operacao || codigoValidado}
                onPress={enviarCodigo} style={[styles.button, styles.secondary]}>
                <Feather name="mail" size={18} color={verde} />
                <Text style={styles.link}>{operacao === "enviar" ? "Solicitando…" : emailSolicitado ? "Reenviar código" : "Enviar código"}</Text>
              </Pressable>

              {!!mensagem && <Text accessibilityLiveRegion="polite" style={styles.subtitle}>{mensagem}</Text>}

              <View style={styles.divider} />

              {!codigoValidado && (
                <>
                  <Text style={styles.label}>Código de recuperação</Text>
                  <TextInput
                    accessibilityLabel="Código de recuperação"
                    onFocus={mostrarCampoEmFoco}
                    autoComplete="one-time-code"
                    keyboardType="number-pad"
                    editable={!operacao && !!emailSolicitado}
                    maxLength={maximoCodigo}
                    placeholder="Código recebido por e-mail"
                    placeholderTextColor={texto}
                    onChangeText={(valor) => {
                      setCodigo(valor.replace(/\D/g, "").slice(0, maximoCodigo));
                      setErro("");
                    }}
                    style={styles.input}
                    value={codigo}
                  />
                </>
              )}
              <Text style={styles.label}>Nova senha</Text>
              <TextInput
                accessibilityLabel="Nova senha"
                onFocus={mostrarCampoEmFoco}
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!operacao && !!emailSolicitado}
                autoCorrect={false}
                secureTextEntry
                onChangeText={(valor) => {
                  setNovaSenha(valor);
                  setErro("");
                }}
                style={styles.input}
                value={novaSenha}
              />
              <Text style={styles.passwordHint}>{mensagemRequisitosSenha}</Text>
              <Text style={styles.label}>Confirmar nova senha</Text>
              <TextInput
                accessibilityLabel="Confirmar nova senha"
                onFocus={mostrarCampoEmFoco}
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!operacao && !!emailSolicitado}
                autoCorrect={false}
                secureTextEntry
                onChangeText={(valor) => {
                  setConfirmacao(valor);
                  setErro("");
                }}
                returnKeyType="done"
                onSubmitEditing={redefinirSenha}
                style={styles.input}
                value={confirmacao}
              />

              {erro ? (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{erro}</Text>
              ) : null}

              <Pressable accessibilityRole="button" disabled={!!operacao || !emailSolicitado}
                onPress={redefinirSenha} style={[styles.button, styles.primary, (!!operacao || !emailSolicitado) && styles.disabled]}>
                <Text style={styles.primaryText}>{operacao === "redefinir" ? "Salvando…" : "Redefinir senha"}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  disabled: { 
    opacity: 0.6 
  },
  screen: { 
    flex: 1, 
    backgroundColor: creme 
  },
  keyboard: { 
    flex: 1 
  },
  scroll: { 
    flexGrow: 1, 
    paddingHorizontal: 24, 
    paddingBottom: 24 
  },
  content: { 
    width: "100%", 
    maxWidth: 480, 
    alignSelf: "center" 
  },
  back: { 
    gap: 8, 
    alignSelf: "flex-start", 
    minHeight: 44, 
    flexDirection: "row", 
    alignItems: "center" 
  },
  header: { 
    alignItems: "center", 
    marginTop: 12, 
    marginBottom: 24, 
    gap: 8 
  },
  logo: { 
    width: 112, 
    height: 84, 
    marginBottom: 6 
  },
  title: { 
    color: verde, 
    fontSize: 30, 
    fontWeight: "800", 
    textAlign: "center" 
  },
  subtitle: { 
    color: texto, 
    fontSize: 16, 
    textAlign: "center" 
  },
  form: { 
    gap: 8 
  },
  label: { 
    color: verde, 
    fontWeight: "700", 
    fontSize: 15, 
    marginTop: 4 
  },
  input: {
    color: texto, 
    backgroundColor: branco, 
    borderColor: borda, 
    borderWidth: 1,
    borderRadius: 12, 
    minHeight: 50, 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    fontSize: 16,
  },
  passwordHint: {
    color: texto,
    fontSize: 13,
    lineHeight: 18,
  },
  divider: { 
    height: StyleSheet.hairlineWidth, 
    backgroundColor: borda, 
    marginVertical: 10 
  },
  button: {
    borderRadius: 12, 
    minHeight: 48, 
    alignItems: "center", 
    justifyContent: "center",
    padding: 10, 
    flexDirection: "row", 
    gap: 8, 
    marginTop: 4,
  },
  secondary: { 
    borderColor: verde, 
    borderWidth: 1 
  },
  primary: { 
    backgroundColor: verde 
  },
  link: { 
    color: verde, 
    fontWeight: "700", 
    fontSize: 15 
  },
  primaryText: { 
    color: branco, 
    fontSize: 17, 
    fontWeight: "800" 
  },
  error: { 
    color: "#8A2926", 
    fontSize: 14 
  },
});
