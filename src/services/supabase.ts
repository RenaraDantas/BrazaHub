import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = url && chave
  ? createClient(url, chave, {
      auth: {
        ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        lock: processLock,
      },
    })
  : null;

if (supabase && Platform.OS !== "web") {
  const auth = supabase.auth;

  if (AppState.currentState === "active") void auth.startAutoRefresh();

  AppState.addEventListener("change", (estado) => {
    if (estado === "active") {
      void auth.startAutoRefresh();
    } else {
      void auth.stopAutoRefresh();
    }
  });
}
