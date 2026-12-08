import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { alterarBloqueio, listarBloqueados, type ProfissionalBloqueado } from "../services/moderacaoCatalogo";

const verde = "#17463B";

export default function ProfissionaisBloqueados() {
  const [lista, setLista] = useState<ProfissionalBloqueado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const operacao = useRef(false);

  useFocusEffect(useCallback(() => {
    let ativo = true;
    listarBloqueados().then((registros) => {
      if (ativo) setLista(registros);
    }).catch(() => {
      if (ativo) setErro("Não foi possível carregar os bloqueios.");
    }).finally(() => {
      if (ativo) setCarregando(false);
    });
    return () => { ativo = false; };
  }, []));

  async function desbloquear(profissional: ProfissionalBloqueado) {
    if (operacao.current) return;
    operacao.current = true;
    setOcupado(true);
    setErro("");
    try {
      await alterarBloqueio(profissional, false);
      setLista((atuais) => atuais.filter(({ id }) => id !== profissional.id));
    } catch {
      setErro("Não foi possível desbloquear o profissional. Tente novamente.");
    } finally {
      operacao.current = false;
      setOcupado(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace("/buscarServicos")} style={styles.acao}>
          <Text style={styles.link}>Voltar</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.titulo}>Profissionais bloqueados</Text>
        <Text style={styles.texto}>Os bloqueios são guardados neste aparelho.</Text>
        {!!erro && <Text accessibilityRole="alert" style={styles.texto}>{erro}</Text>}
        {carregando ? <ActivityIndicator accessibilityLabel="Carregando bloqueios" color={verde} /> : (
          !lista.length && !erro && <Text style={styles.texto}>Você ainda não bloqueou nenhum profissional.</Text>
        )}
        {lista.map((profissional) => (
          <View key={profissional.id} style={styles.item}>
            <Text style={styles.texto}>{profissional.nome}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Desbloquear ${profissional.nome}`}
              disabled={ocupado} onPress={() => desbloquear(profissional)} style={styles.acao}>
              <Text style={styles.link}>Desbloquear</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#FFF8ED" },
  conteudo: { alignSelf: "center", width: "100%", maxWidth: 560, gap: 12, padding: 24 },
  titulo: { fontSize: 24, fontWeight: "800", color: verde },
  texto: { color: "#263630", fontSize: 16 },
  link: { color: verde, fontSize: 16, fontWeight: "700" },
  acao: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" },
  item: { borderWidth: 1, borderColor: "#C8BFAE", backgroundColor: "#FFFFFF", borderRadius: 12, paddingHorizontal: 14, paddingTop: 12 },
});
