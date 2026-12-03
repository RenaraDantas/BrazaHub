import { StyleSheet, Text, TouchableOpacity, type TouchableOpacityProps } from "react-native";

type ButtonProps = TouchableOpacityProps & {
  label: string;
};

export function Button({ label, style, disabled, ...rest }: ButtonProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      style={[styles.container, style, disabled && styles.disabled]}
    >
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#17463B",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
});
