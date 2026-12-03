import { Feather } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, TextInput, View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

type InputProps = TextInputProps & {
  icon?: keyof typeof Feather.glyphMap;
  leftComponent?: ReactNode;
  rightComponent?: ReactNode;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Input({
  icon,
  leftComponent,
  rightComponent,
  style,
  containerStyle,
  multiline,
  ...rest
}: InputProps) {
  return (
    <View style={[styles.container, multiline && styles.containerMultiline, containerStyle]}>
      {leftComponent}
      {icon && !leftComponent && (
        <Feather
          name={icon}
          size={22}
          color="#17463B"
          style={[styles.icon, multiline && styles.iconMultiline]}
        />
      )}
      <TextInput
        multiline={multiline}
        placeholderTextColor="#596C64"
        style={[styles.input, multiline && styles.inputMultiline, style]}
        {...rest}
      />
      {rightComponent}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#986E3E",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  containerMultiline: {
    alignItems: "flex-start",
    paddingTop: 10,
  },
  icon: {
    marginRight: 4,
  },
  iconMultiline: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    fontSize: 16,
    paddingHorizontal: 4,
    paddingVertical: 10,
    color: "#263630",
  },
  inputMultiline: {
    minHeight: 120,
    paddingTop: 0,
    textAlignVertical: "top",
  },
});
