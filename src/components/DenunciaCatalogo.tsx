import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "./button";
import { enviarDenuncia, motivosDenuncia, type MotivoDenuncia } from "../services/moderacaoCatalogo";

const verde = "#17463B";

export default function DenunciaCatalogo({ id, foto, fechar }: {
  id: string;
  foto: string | null;
  fechar: () => void;
}) {
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState("");
  const [concluido, setConcluido] = useState(false);
  const operacao = useRef(false);

  async function enviar() {
    if (!motivo || operacao.current) return;
    operacao.current = true;
    setEnviando(true);
    setRetorno("");
    try {
      const resultado = await enviarDenuncia(id, foto, motivo);
      const mensagens = {
        recebida: "Denúncia recebida. Vamos analisar o conteúdo.",
        ja_enviada: "Já recebemos uma denúncia sua sobre este conteúdo hoje.",
        limite: "O limite de denúncias foi atingido. Tente novamente mais tarde.",
        indisponivel: "Este conteúdo não está mais disponível para denúncia.",
      };
      setRetorno(mensagens[resultado]);
      setConcluido(resultado !== "limite");
    } catch {
      setRetorno("Não foi possível enviar a denúncia. Confira a conexão e tente novamente.");
    } finally {
      operacao.current = false;
      setEnviando(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={() => { if (!operacao.current) fechar(); }}>
      <SafeAreaView style={styles.tela}>
        <ScrollView contentContainerStyle={styles.conteudo}>
          <Text accessibilityRole="header" style={styles.titulo}>{foto ? "Denunciar foto" : "Denunciar profissional ou anúncio"}</Text>
          {!concluido && (
            <>
              <Text style={styles.texto}>Escolha o motivo da denúncia.</Text>
              <View accessibilityRole="radiogroup">
                {motivosDenuncia.map(([valor, rotulo]) => (
                  <Pressable key={valor} accessibilityRole="radio" accessibilityState={{ checked: motivo === valor, disabled: enviando }}
                    disabled={enviando} onPress={() => setMotivo(valor)}
                    style={[styles.opcao, motivo === valor && styles.selecionada]}>
                    <Text style={styles.texto}>{rotulo}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          {!!retorno && <Text accessibilityLiveRegion="polite" style={styles.texto}>{retorno}</Text>}
          {!concluido && (
            <Pressable accessibilityRole="button" disabled={!motivo || enviando} onPress={enviar}
              style={[styles.botao, (!motivo || enviando) && styles.desabilitado]}>
              <Text style={styles.botaoTexto}>{enviando ? "Enviando…" : "Enviar denúncia"}</Text>
            </Pressable>
          )}
          {concluido ? (
            <Button label="Fechar" onPress={fechar} disabled={enviando} />
          ) : (
            <Pressable accessibilityRole="button" disabled={enviando} onPress={fechar} style={styles.cancelar}>
              <Text style={styles.texto}>Cancelar</Text>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#FFF8ED" },
  conteudo: { alignSelf: "center", width: "100%", maxWidth: 560, gap: 16, padding: 24 },
  titulo: { fontSize: 24, fontWeight: "800", color: verde },
  texto: { fontSize: 16, color: "#263630" },
  opcao: { padding: 14, marginBottom: 8, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: "#C8BFAE" },
  selecionada: { backgroundColor: "#E5EFEA", borderColor: verde },
  botao: { padding: 14, minHeight: 48, borderRadius: 10, alignItems: "center", backgroundColor: verde },
  botaoTexto: { color: "#FFFFFF", fontWeight: "700" },
  desabilitado: { opacity: 0.5 },
  cancelar: { minHeight: 48, justifyContent: "center", alignItems: "center" },
});
