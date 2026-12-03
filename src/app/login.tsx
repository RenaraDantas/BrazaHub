import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ActivityIndicator,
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
import { supabase } from "../services/supabase";

const verde = "#17463B";
const creme = "#FFF8ED";
const texto = "#263630";
const borda = "#986E3E";
const branco = "#FFFFFF";
const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginProfissional() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [sessao, setSessao] = useState<Session | null>(null);
  const [carregandoSessao, setCarregandoSessao] = useState(Boolean(supabase));
  const [processando, setProcessando] = useState(false);
  const operacaoEmAndamento = useRef(false);
  const senhaRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, sessaoAtual) => {
      setSessao(sessaoAtual);
      setCarregandoSessao(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function entrar() {
    if (operacaoEmAndamento.current) return;
    if (!formatoEmail.test(email.trim())) {
      setErro("Digite um e-mail válido.");
      return;
    }

    if (!senha) {
      setErro("Digite sua senha.");
      senhaRef.current?.focus();
      return;
    }

    if (!supabase) {
      setErro("Configure a conexão com o Supabase no arquivo .env e reinicie o Expo.");
      return;
    }

    operacaoEmAndamento.current = true;
    setProcessando(true);
    setErro("");
    Keyboard.dismiss();

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: senha,
      });

      if (error) {
        setErro(error.code === "email_not_confirmed"
          ? "Confirme seu e-mail antes de entrar."
          : "Não foi possível entrar. Confira o e-mail e a senha e tente novamente.");
        return;
      }

      setSenha("");
    } catch {
      setErro("Verifique a conexão e tente novamente.");
    } finally {
      operacaoEmAndamento.current = false;
      setProcessando(false);
    }
  }

  async function sair() {
    if (!supabase || operacaoEmAndamento.current) return;
    operacaoEmAndamento.current = true;
    setProcessando(true);
    setErro("");

    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) setErro("Não foi possível encerrar a sessão. Tente novamente.");
    } catch {
      setErro("Não foi possível encerrar a sessão. Verifique a conexão.");
    } finally {
      operacaoEmAndamento.current = false;
      setProcessando(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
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

            <View style={styles.header}>
              <Image
                source={require("../assets/brazahub-logo.png")}
                style={styles.logo}
                resizeMode="contain"
                accessible
                accessibilityLabel="BrazaHub"
              />
              <Text accessibilityRole="header" style={styles.title}>Acesso profissional</Text>
              <Text style={styles.subtitle}>Entre para gerenciar seu anúncio.</Text>
            </View>

            {carregandoSessao ? (
              <ActivityIndicator accessibilityLabel="Verificando sessão" color={verde} />
            ) : sessao ? (
              <Redirect href="/(tabsProf)/perfilProf" />
            ) : (
              <>
                <View style={styles.form}>
                  <View style={styles.group}>
                    <Text style={styles.label}>E-mail</Text>
                    <View style={styles.field}>
                      <Feather name="mail" size={20} color={verde} />
                      <TextInput
                        accessibilityLabel="E-mail"
                        autoCapitalize="none"
                        autoComplete="email"
                        autoCorrect={false}
                        keyboardType="email-address"
                        returnKeyType="next"
                        onSubmitEditing={() => senhaRef.current?.focus()}
                        onChangeText={(value) => {
                          setEmail(value);
                          setErro("");
                        }}
                        style={styles.input}
                        value={email}
                      />
                    </View>
                  </View>

                  <View style={styles.group}>
                    <Text style={styles.label}>Senha</Text>
                    <View style={styles.field}>
                      <Feather name="lock" size={20} color={verde} />
                      <TextInput
                        ref={senhaRef}
                        accessibilityLabel="Senha"
                        autoCapitalize="none"
                        autoComplete="current-password"
                        autoCorrect={false}
                        returnKeyType="go"
                        onSubmitEditing={entrar}
                        onChangeText={(value) => {
                          setSenha(value);
                          setErro("");
                        }}
                        secureTextEntry={!mostrarSenha}
                        style={styles.input}
                        value={senha}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                        onPress={() => setMostrarSenha((visivel) => !visivel)}
                        style={styles.visibility}
                      >
                        <Feather name={mostrarSenha ? "eye-off" : "eye"} size={21} color={verde} />
                      </Pressable>
                    </View>
                  </View>

                  {erro ? (
                    <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.error}>
                      {erro}
                    </Text>
                  ) : null}

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/novaSenha")}
                    style={styles.recovery}
                  >
                    <Text style={styles.link}>Esqueci minha senha</Text>
                  </Pressable>

                  <Pressable accessibilityRole="button" disabled={processando} onPress={entrar} style={styles.primary}>
                    <Text style={styles.primaryText}>{processando ? "Entrando…" : "Entrar"}</Text>
                  </Pressable>
                </View>

                <View style={styles.register}>
                  <Text style={styles.subtitle}>Ainda não tem conta profissional?</Text>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push("/cadastroProf")}
                    style={styles.registerLink}
                  >
                    <Text style={styles.link}>Anunciar meu serviço</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    marginTop: 12,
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
    width: 176,
    height: 132,
    marginBottom: 12
  },
  title: {
    marginTop: 22,
    color: verde,
    fontSize: 31,
    fontWeight: "800",
    textAlign: "center"
  },
  subtitle: {
    color: texto,
    fontSize: 16,
    textAlign: "center"
  },
  form: {
    gap: 12
  },
  group: {
    gap: 6
  },
  label: {
    color: verde,
    fontWeight: "700",
    fontSize: 15
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 54,
    borderWidth: 1,
    borderColor: borda,
    backgroundColor: branco,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 6,
  },
  input: {
    flex: 1,
    minHeight: 44,
    color: texto,
    fontSize: 16
  },
  visibility: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center"
  },
  error: {
    color: "#8A2926",
    fontSize: 14
  },
  recovery: {
    alignSelf: "flex-end",
    justifyContent: "center",
    minHeight: 44
  },
  link: {
    alignItems: "center",
    color: verde,
    fontWeight: "700",
    fontSize: 15
  },
  primary: {
    backgroundColor: verde,
    borderRadius: 12,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  primaryText: {
    color: branco,
    fontSize: 17,
    fontWeight: "800"
  },
  register: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: borda,
    marginTop: 25,
    paddingTop: 19,
  },
  registerLink: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8
  },
});
