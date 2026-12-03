import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: LARGURA_TELA } = Dimensions.get("window");

interface Props {
    visivel: boolean;
    imagemUrl: string | null;
    imagens?: string[];
    aoFechar: () => void;
}

export default function VisualizadorImagem({
    visivel,
    imagemUrl,
    imagens,
    aoFechar,
}: Props) {
    const insets = useSafeAreaInsets();
    const listaRef = useRef<FlatList<string>>(null);

    const listaImagens =
        imagens && imagens.length > 0
            ? imagens
            : imagemUrl
                ? [imagemUrl]
                : [];

    const indiceInicial = Math.max(
        0,
        listaImagens.indexOf(imagemUrl ?? "")
    );

    const [indiceAtual, setIndiceAtual] = useState(indiceInicial);
    const [carregandoUrl, setCarregandoUrl] = useState<string | null>(null);

    useEffect(() => {
        if (visivel) {
            setIndiceAtual(indiceInicial);
        }
    }, [visivel, imagemUrl, indiceInicial]);

    const aoMudarImagem = useRef(
        ({
            viewableItems,
        }: {
            viewableItems: Array<{
                index?: number | null;
            }>;
        }) => {
            if (viewableItems.length > 0) {
                const indice = viewableItems[0].index;

                if (typeof indice === "number") {
                    setIndiceAtual(indice);
                }
            }
        }
    ).current;

    return (
        <Modal
            visible={visivel}
            transparent={false}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={aoFechar}
        >
            <StatusBar style="light" />

            <View style={styles.container}>
                <FlatList
                    ref={listaRef}
                    data={listaImagens}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item, index) => `${index}-${item}`}
                    initialScrollIndex={indiceInicial}
                    getItemLayout={(_, index) => ({
                        length: LARGURA_TELA,
                        offset: LARGURA_TELA * index,
                        index,
                    })}
                    onViewableItemsChanged={aoMudarImagem}
                    viewabilityConfig={{
                        itemVisiblePercentThreshold: 50,
                    }}
                    renderItem={({ item }) => (
                        <View
                            style={[
                                styles.pagina,
                                { width: LARGURA_TELA },
                            ]}
                        >
                            {carregandoUrl === item && (
                                <ActivityIndicator
                                    size="large"
                                    color="#ffffff"
                                    style={styles.carregando}
                                />
                            )}

                            <Image
                                source={{ uri: item }}
                                style={styles.imagem}
                                resizeMode="contain"
                                onLoadStart={() => setCarregandoUrl(item)}
                                onLoadEnd={() =>
                                    setCarregandoUrl((atual) =>
                                        atual === item ? null : atual
                                    )
                                }
                            />
                        </View>
                    )}
                />

                <View
                    style={[
                        styles.barraSuperior,
                        { paddingTop: Math.max(insets.top, 20) + 12 },
                    ]}
                    pointerEvents="box-none"
                >
                    <Text style={styles.contador}>
                        {listaImagens.length > 0
                            ? `${indiceAtual + 1} / ${listaImagens.length}`
                            : ""}
                    </Text>

                    <Pressable
                        onPress={aoFechar}
                        style={styles.botaoFechar}
                        accessibilityLabel={("fechar_foto")}
                    >
                        <Feather name="x" size={28} color="#ffffff" />
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#000000",
    },
    pagina: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    imagem: {
        width: "100%",
        height: "100%",
    },
    carregando: {
        position: "absolute",
    },
    barraSuperior: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    contador: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "600",
    },
    botaoFechar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(255,255,255,0.18)",
        justifyContent: "center",
        alignItems: "center",
    },
});
