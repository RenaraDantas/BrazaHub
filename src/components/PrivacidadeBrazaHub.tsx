import { regrasPublicacao } from "../services/moderacaoCatalogo";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

const verde = "#17463B";
const creme = "#FFF8ED";
const texto = "#263630";
const borda = "#E2D6C4";
export const VERSAO_AVISO_PRIVACIDADE = "2026-12-02.v3";
const responsavel = { nome: "Renara Dantas", email: "rehh.dev@gmail.com" };

const secoes = [
  {
    titulo: "1. Quem é responsável pelos dados",
    texto: `${responsavel.nome} é responsável pelo tratamento dos dados pessoais no BrazaHub. Para dúvidas ou pedidos sobre seus dados, escreva para ${responsavel.email}.`,
  },
  {
    titulo: "2. Quais dados usamos e para quê",
    texto: "Usamos seu e-mail, identificador de conta e dados de autenticação para criar a conta e permitir o acesso. O perfil profissional guarda nome, nome da empresa, telefone, rua e número, cidade, código postal, categoria, descrição, site e redes sociais que você informa. Logo e fotos são opcionais. Também registramos a versão do aviso que você confirmou e a data e hora do cadastro. Logs técnicos e dados de sessão ajudam a manter o serviço seguro e a investigar falhas. Contamos uma visita por instalação do BrazaHub a cada perfil público. O aplicativo guarda um código aleatório para esse fim, e o banco armazena apenas uma versão codificada desse código por perfil. Usamos também uma chave temporária derivada da conexão para limitar abusos, sem guardar o endereço IP no contador.",
  },
  {
    titulo: "3. Bases legais e dados obrigatórios",
    texto: "O tratamento necessário para abrir a conta e fornecer o perfil solicitado se baseia na execução do serviço ou nas medidas solicitadas antes da contratação (artigo 6(1)(b) do UK GDPR). Para proteger contas e investigar falhas ou abusos, a base é o interesse legítimo em manter o serviço seguro (artigo 6(1)(f)). Quando uma obrigação legal exigir retenção ou divulgação, aplica-se o artigo 6(1)(c). Nome, e-mail, telefone, senha, endereço e categoria são exigidos pelo formulário para criar o perfil e o anúncio nesta versão. Você pode deixar os demais campos e as imagens em branco.",
  },
  {
    titulo: "4. Localização opcional",
    texto: "Ao tocar no ícone de localização, você pode autorizar o uso da posição do aparelho para preencher o endereço. Nesse recurso opcional, usamos seu consentimento (artigo 6(1)(a)). Você pode digitar o endereço manualmente e retirar a permissão nas configurações do celular a qualquer momento. A retirada não afeta o tratamento anterior. O cadastro envia os campos de endereço ao Supabase, sem incluir as coordenadas nesse envio.",
  },
  {
    titulo: "5. Quem pode receber os dados",
    texto: "O Supabase processa dados para autenticação, banco de dados e armazenamento de imagens. Assim que a conta é ativada, o anúncio é publicado automaticamente. Qualquer pessoa com acesso ao catálogo, mesmo sem conta, pode ver o nome da empresa ou o nome informado no cadastro, a categoria, a cidade, a descrição e o logo. O telefone e o e-mail são mostrados por padrão e podem ser ocultados em Editar perfil. A região da busca é identificada pela cidade. As letras iniciais do código postal também ficam disponíveis no catálogo para identificar a região quando a cidade não está no mapeamento. O endereço completo fica privado por padrão. O profissional pode exibi-lo em Editar perfil. O site e as redes sociais ficam no perfil privado. As novas fotos adicionadas à galeria pública aparecem no perfil quando o envio termina. Fotos guardadas anteriormente como privadas continuam privadas. As imagens selecionadas no cadastro ficam no aparelho até que você tenha acesso à conta e abra o perfil no mesmo aparelho. A responsável pelo BrazaHub pode acessar os dados necessários para operar o teste e atender pedidos. Dados também podem ser divulgados a autoridades quando a lei exigir.",
  },
  {
    titulo: "6. Transferências internacionais",
    texto: "A região principal do projeto no Supabase fica na Irlanda, no Espaço Econômico Europeu, reconhecido como adequado pelo Reino Unido. Conforme o serviço, o Supabase e seus fornecedores podem processar dados em outros países, incluindo os Estados Unidos. O aditivo de tratamento do Supabase prevê salvaguardas contratuais para transferências restritas, incluindo o adendo britânico às cláusulas contratuais padrão quando aplicável. Você pode pedir informações sobre as salvaguardas pelo e-mail de contato.",
    link: { rotulo: "Aditivo de tratamento de dados do Supabase", url: "https://supabase.com/legal/customer-resources/data-processing-addendum" },
  },
  {
    titulo: "7. Por quanto tempo os dados são guardados",
    texto: "Os dados de conta e perfil são mantidos enquanto necessários para disponibilizar a conta e concluir o teste solicitado. Para decidir o que deve ser mantido após o encerramento, consideramos a necessidade de atender pedidos pendentes, resolver incidentes, cumprir obrigações legais ou tratar disputas. Cópias em backup seguem o ciclo técnico do serviço de hospedagem. Você pode pedir que o anúncio seja retirado, solicitar a exclusão dos dados ou obter informações sobre a retenção pelo e-mail de contato.",
  },
  {
    titulo: "8. Seus direitos",
    texto: "Você pode pedir acesso, correção, exclusão, limitação de uso e portabilidade dos seus dados, conforme as condições legais. Também pode se opor ao tratamento baseado em interesse legítimo e retirar seu consentimento para recursos opcionais. Use o e-mail de contato para exercer seus direitos. Você também pode apresentar uma reclamação ao Information Commissioner’s Office (ICO).",
    link: { rotulo: "Apresentar uma reclamação ao ICO", url: "https://ico.org.uk/make-a-complaint/" },
  },
  {
    titulo: "9. Denúncias e bloqueios",
    texto: "Para analisar uma denúncia, guardamos o anúncio, a foto quando indicada, o motivo e a data. Usamos uma chave temporária derivada da conexão para reduzir envios repetidos. Sua lista de profissionais bloqueados fica neste aparelho.",
  },
  {
    titulo: "10. Decisões automatizadas e confirmação",
    texto: "O BrazaHub não usa decisões tomadas apenas por meios automatizados com efeitos jurídicos ou impacto semelhante nesta versão. O botão de confirmação registra que você leu o aviso e quer criar a conta. A permissão para usar a localização é solicitada separadamente.",
  },
];

function abrirLink(url: string) {
  void Linking.openURL(url).catch(() => {
    Alert.alert("Link indisponível", "Tente novamente.");
  });
}

export function PrivacidadeBrazaHub() {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setAberto(true)} style={styles.atalho}>
        <Feather name="shield" size={16} color={verde} />
        <Text style={styles.textoAtalho}>Política de privacidade</Text>
      </Pressable>
      {aberto && <JanelaPrivacidadeBrazaHub fechar={() => setAberto(false)} />}
    </>
  );
}

export function JanelaPrivacidadeBrazaHub({ fechar, confirmar, somenteRegras = false }: {
  fechar: () => void;
  confirmar?: () => void;
  somenteRegras?: boolean;
}) {
  return (
    <Modal visible animationType="slide" onRequestClose={fechar}>
      <SafeAreaView style={styles.tela}>
        <StatusBar style="dark" />
        {!confirmar && (
          <View style={styles.barra}>
            <Pressable accessibilityRole="button" onPress={fechar} style={styles.fechar}>
              <Feather name="arrow-left" size={20} color={verde} />
              <Text style={styles.textoFechar}>Voltar</Text>
            </Pressable>
          </View>
        )}

        <ScrollView style={styles.rolagem} contentContainerStyle={styles.conteudo}>
          <Text accessibilityRole="header" style={styles.titulo}>{somenteRegras ? "Regras de publicação" : "Aviso de privacidade"}</Text>
          {!somenteRegras && (
            <>
              <Text style={styles.paragrafo}>BrazaHub · 2 de dezembro de 2026 · versão 3</Text>
              <Pressable accessibilityRole="link" onPress={() => abrirLink(`mailto:${responsavel.email}`)}>
                <Text style={styles.link}>{responsavel.nome} · {responsavel.email}</Text>
              </Pressable>

              {confirmar && (
                <Text style={styles.destaque}>
                  Assim que sua conta for ativada, seu anúncio será publicado. Clientes poderão ver e usar o telefone e o e-mail informados para entrar em contato.
                </Text>
              )}

              {secoes.map(({ titulo, texto, link }) => (
                <View key={titulo} style={styles.secao}>
                  <Text accessibilityRole="header" style={styles.subtitulo}>{titulo}</Text>
                  <Text style={styles.paragrafo}>{texto}</Text>
                  {link && (
                    <Pressable accessibilityRole="link" onPress={() => abrirLink(link.url)}>
                      <Text style={styles.link}>{link.rotulo}</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </>
          )}
          {(confirmar || somenteRegras) && (
            <View style={styles.secao}>
              {!somenteRegras && <Text accessibilityRole="header" style={styles.subtitulo}>Regras de publicação</Text>}
              <Text style={styles.paragrafo}>{regrasPublicacao}</Text>
            </View>
          )}
          {confirmar && (
            <View style={styles.rodape}>
              <Pressable accessibilityRole="button" onPress={confirmar} style={styles.confirmar}>
                <Text style={styles.textoConfirmar}>{somenteRegras ? "Aceitar regras" : "Aceitar regras e criar conta"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={fechar} style={styles.cancelar}>
                <Text style={styles.textoCancelar}>Cancelar</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { 
    flex: 1, 
    backgroundColor: creme 
  },
  atalho: { 
    minHeight: 44, 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    alignSelf: "center",
    alignItems: "center", 
    justifyContent: "center",
    flexDirection: "row", 
    gap: 7 
  },
  textoAtalho: { 
    color: verde, 
    fontSize: 14, 
    fontWeight: "600", 
    textDecorationLine: "underline" 
  },
  barra: { 
    width: "100%", 
    maxWidth: 560, 
    alignSelf: "center", 
    paddingHorizontal: 20 
  },
  fechar: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8, 
    minHeight: 44, 
    alignSelf: "flex-start" 
  },
  textoFechar: { 
    color: verde, 
    fontWeight: "700" 
  },
  rolagem: { 
    flex: 1 
  },
  rodape: { 
    gap: 8, 
    paddingTop: 16, 
    marginTop: 4, 
    borderTopWidth: 1, 
    borderColor: borda 
  },
  cancelar: { 
    minHeight: 44, 
    alignItems: "center", 
    justifyContent: "center", 
    paddingHorizontal: 10 
  },
  textoCancelar: { 
    color: verde, 
    fontSize: 15, 
    fontWeight: "700" 
  },
  confirmar: { 
    minHeight: 48, 
    padding: 12, 
    justifyContent: "center", 
    alignItems: "center", 
    borderRadius: 12, 
    backgroundColor: verde 
  },
  textoConfirmar: { 
    color: "#FFFFFF", 
    fontSize: 16, 
    fontWeight: "700", 
    textAlign: "center" 
  },
  conteudo: { 
    width: "100%", 
    maxWidth: 560, 
    alignSelf: "center", 
    padding: 22, 
    paddingBottom: 36, 
    gap: 13 
  },
  destaque: { 
    fontSize: 15, 
    lineHeight: 22, 
    color: verde, 
    fontWeight: "700" 
  },
  titulo: { 
    fontSize: 25, 
    fontWeight: "800", 
    color: verde 
  },
  secao: { 
    padding: 14, 
    gap: 6, 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: borda, 
    backgroundColor: "#FFFFFF" 
  },
  subtitulo: { 
    fontSize: 16, 
    fontWeight: "700", 
    color: verde 
  },
  paragrafo: { 
    fontSize: 15, 
    lineHeight: 22, 
    color: texto 
  },
  link: { 
    fontSize: 15, 
    lineHeight: 22, 
    color: verde, 
    textDecorationLine: "underline", 
    paddingVertical: 4 
  },
});
