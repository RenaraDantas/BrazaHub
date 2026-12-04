import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const chaveBoasVindas = "brazahub:boas-vindas-vistas";
const duracaoAbertura = 5000;
const creme = "#FFF8ED";
const verde = "#17463B";
const dourado = "#F2B544";

type Etapa = "verificando" | "abertura" | "inicio";

export function BoasVindasBrazaHub({ children }: { children: ReactNode }) {
  const { origem } = useLocalSearchParams<{ origem?: string }>();
  const retornandoAoInicio = origem === "catalogo" || origem === "perfil";
  const [etapa, setEtapa] = useState<Etapa>("verificando");
  const [reduzirMovimento, setReduzirMovimento] = useState(true);
  const entrada = useRef(new Animated.Value(0)).current;
  const saida = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (retornandoAoInicio) {
      setEtapa("inicio");
      return;
    }

    let ativo = true;

    async function verificarPrimeiraAbertura() {
      try {
        const jaViu = await AsyncStorage.getItem(chaveBoasVindas);
        if (!ativo) return;
        if (jaViu === "1") {
          setEtapa("inicio");
          return;
        }

        const reduzir = await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
        if (!ativo) return;
        await AsyncStorage.setItem(chaveBoasVindas, "1");
        if (ativo) {
          setReduzirMovimento(reduzir);
          setEtapa("abertura");
        }
      } catch {
        if (ativo) setEtapa("inicio");
      }
    }

    void verificarPrimeiraAbertura();
    return () => {
      ativo = false;
    };
  }, [retornandoAoInicio]);

  useEffect(() => {
    if (retornandoAoInicio || etapa !== "abertura") return;

    const fim = setTimeout(() => setEtapa("inicio"), duracaoAbertura);
    if (reduzirMovimento) return () => clearTimeout(fim);

    const animacaoEntrada = Animated.timing(entrada, {
      toValue: 1,
      duration: 780,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const animacaoSaida = Animated.sequence([
      Animated.delay(duracaoAbertura - 350),
      Animated.timing(saida, {
        toValue: 0,
        duration: 350,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]);

    animacaoEntrada.start();
    animacaoSaida.start();
    return () => {
      clearTimeout(fim);
      animacaoEntrada.stop();
      animacaoSaida.stop();
    };
  }, [entrada, etapa, reduzirMovimento, retornandoAoInicio, saida]);

  if (retornandoAoInicio || etapa === "inicio") return <>{children}</>;

  const animacao = reduzirMovimento ? undefined : {
    opacity: entrada,
    transform: [{
      translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
    }],
  };

  return (
    <View style={styles.tela}>
      <StatusBar style="dark" hidden={false} />
      {etapa === "abertura" && (
        <Animated.View style={[styles.quadro, !reduzirMovimento && { opacity: saida }]}>
          <Image
            accessible={false}
            source={require("../assets/brazahub-fundo-abertura.jpg")}
            resizeMode="cover"
            style={styles.fundo}
          />
          <SafeAreaView style={styles.areaSegura}>
            <Animated.View style={[styles.conteudo, animacao]}>
              <Image
                accessible
                accessibilityLabel="BrazaHub"
                source={require("../assets/brazahub-logo.png")}
                resizeMode="contain"
                style={styles.logo}
              />
              <View style={styles.traco} />
              <Text accessibilityRole="header" style={styles.slogan}>
                O talento que procura está perto de você.
              </Text>
            </Animated.View>
          </SafeAreaView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { 
    flex: 1, 
    backgroundColor: creme 
  },
  quadro: { 
    flex: 1 
  },
  fundo: { 
    position: "absolute", 
    top: 0, 
    left: 0, 
    width: "100%", 
    height: "100%", 
    opacity: 0.48 
  },
  areaSegura: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    paddingHorizontal: 28 
  },
  conteudo: { 
    alignItems: "center", 
    width: "100%", 
    maxWidth: 400, 
    gap: 17 
  },
  logo: { 
    width: "72%", 
    maxWidth: 232,
    aspectRatio: 4 / 3 
  },
  traco: { 
    width: 34, 
    height: 3, 
    borderRadius: 2, 
    backgroundColor: dourado 
  },
  slogan: {
    color: verde, 
    fontSize: 30, 
    lineHeight: 35, 
    fontWeight: "800",
    maxWidth: 310, 
    textAlign: "center",
  },
});
