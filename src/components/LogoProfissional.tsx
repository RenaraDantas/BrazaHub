import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { supabase } from "../services/supabase";

export default function LogoProfissional({ id, tamanho = 62 }: { id: string; tamanho?: number }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const cliente = supabase;
    setUrl("");
    if (!cliente) return;
    let ativo = true;
    void cliente.storage.from("brazahub-perfil").createSignedUrl(`${id}/galeria/logo.jpg`, 300)
      .then(({ data }) => { if (ativo && data?.signedUrl) setUrl(data.signedUrl); })
      .catch(() => {});
    return () => { ativo = false; };
  }, [id]);

  const formato = { width: tamanho, height: tamanho, borderRadius: tamanho / 2 };
  return url ? (
    <Image source={{ uri: url }} style={formato} onError={() => setUrl("")} />
  ) : (
    <View style={[styles.placeholder, formato]}>
      <Feather name="briefcase" size={tamanho / 2.8} color="#17463B" />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: "#F5EFE1" },
});
