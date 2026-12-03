import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Keyboard,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BoasVindasBrazaHub } from "../components/BoasVindasBrazaHub";
import { opcoesDeArea, regioesDaInglaterra, TODAS_AS_AREAS } from "../utils/filtrosCatalogo";

const colors = {
  cream: "#FFF8ED",
  green: "#17463B",
  text: "#263630",
  border: "#986E3E",
  white: "#FFFFFF",
};

function TelaInicial() {
  const [regiao, setRegiao] = useState("");
  const [areaSelecionada, setAreaSelecionada] = useState(TODAS_AS_AREAS);
  const [areasAbertas, setAreasAbertas] = useState(false);

  const termoRegiao = regiao.trim().toLowerCase();
  const regiaoSelecionada = regioesDaInglaterra.some(
    (opcao) => opcao.toLowerCase() === termoRegiao,
  );
  const sugestoesDeRegiao = termoRegiao && !regiaoSelecionada
    ? regioesDaInglaterra
        .filter((opcao) => {
          const nome = opcao.toLowerCase();
          return nome.includes(termoRegiao);
        })
        .slice(0, 4)
    : [];

  function buscarServicos() {
    Keyboard.dismiss();
    router.push({
      pathname: "/buscarServicos",
      params: {
        regiao: regiao.trim(),
        area: areaSelecionada === TODAS_AS_AREAS ? "" : areaSelecionada,
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Image
              source={require("../assets/brazahub-logo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="BrazaHub"
            />
            <Text accessibilityRole="header" style={styles.title}>
              Encontre serviços que precisa perto de você
            </Text>
            <Text style={styles.subtitle}>
              Profissionais da comunidade com língua portuguesa.
            </Text>
          </View>

          <View style={styles.searchForm}>
            <View style={styles.field}>
              <Feather name="map-pin" size={22} color={colors.green} />
              <TextInput
                accessibilityLabel="Região ou cidade"
                autoCapitalize="words"
                onChangeText={setRegiao}
                placeholder="Região (ex.: London, Surrey)"
                placeholderTextColor={colors.text}
                returnKeyType="search"
                onSubmitEditing={buscarServicos}
                style={styles.input}
                value={regiao}
              />
            </View>

            {sugestoesDeRegiao.length > 0 && (
              <View style={styles.optionList}>
                {sugestoesDeRegiao.map((opcao) => (
                  <Pressable
                    key={opcao}
                    accessibilityRole="button"
                    onPress={() => setRegiao(opcao)}
                    style={styles.listOption}
                  >
                    <Text style={styles.fieldText}>{opcao}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Área de atuação: ${areaSelecionada}`}
              accessibilityState={{ expanded: areasAbertas }}
              onPress={() => setAreasAbertas((abertas) => !abertas)}
              style={styles.field}
            >
              <Feather name="grid" size={21} color={colors.green} />
              <Text style={styles.fieldText}>{areaSelecionada}</Text>
              <Feather
                name={areasAbertas ? "chevron-up" : "chevron-down"}
                size={22}
                color={colors.green}
              />
            </Pressable>

            {areasAbertas && (
              <View style={styles.optionList}>
                {opcoesDeArea.map((opcao) => (
                  <Pressable
                    key={opcao}
                    accessibilityRole="button"
                    accessibilityState={{ selected: opcao === areaSelecionada }}
                    onPress={() => {
                      setAreaSelecionada(opcao);
                      setAreasAbertas(false);
                    }}
                    style={styles.listOption}
                  >
                    <Text style={styles.fieldText}>{opcao}</Text>
                    {opcao === areaSelecionada && (
                      <Feather name="check" size={20} color={colors.green} />
                    )}
                  </Pressable>
                ))}
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={buscarServicos}
              style={[styles.button, styles.primaryButton]}
            >
              <Feather name="search" size={22} color={colors.white} />
              <Text style={[styles.buttonText, styles.primaryText]}>
                Buscar serviços
              </Text>
            </Pressable>
          </View>

          <View style={styles.professionalActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/cadastroProf")}
              style={[styles.button, styles.secondaryButton]}
            >
              <Feather name="briefcase" size={21} color={colors.green} />
              <Text style={styles.buttonText}>Anunciar meu serviço</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/login")}
              style={styles.login}
            >
              <Text style={styles.loginText}>Já tenho conta</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function Index() {
  return (
    <BoasVindasBrazaHub>
      <TelaInicial />
    </BoasVindasBrazaHub>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  content: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 26,
  },
  logo: {
    width: 176,
    marginTop: 50,
    height: 132,
    marginBottom: 24,
  },
  title: {
    color: colors.green,
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 32,
  },
  subtitle: {
    color: colors.text,
    fontSize: 16,
    marginTop: 10,
    textAlign: "center",
  },
  searchForm: {
    gap: 12,
  },
  field: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
  },
  fieldText: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  input: {
    flex: 1,
    minHeight: 36,
    paddingVertical: 0,
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  optionList: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
  },
  listOption: {
    minHeight: 44,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryButton: {
    backgroundColor: colors.green,
    marginTop: 4,
  },
  secondaryButton: {
    borderColor: colors.green,
    borderWidth: 1.5,
  },
  buttonText: {
    color: colors.green,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    flexShrink: 1,
  },
  primaryText: {
    color: colors.white,
  },
  professionalActions: {
    marginTop: 32,
    paddingTop: 32,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  login: {
    alignSelf: "center",
    justifyContent: "center",
    minHeight: 44,
    marginTop: 6,
    paddingHorizontal: 16,
  },
  loginText: {
    color: colors.green,
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});
