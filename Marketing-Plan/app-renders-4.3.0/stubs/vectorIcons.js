// The app's icon font, drawn by the browser from the same glyph map.
import React from "react";
import { Text } from "react-native";
import glyphs from "ionicons-glyphmap";

export function Ionicons({ name, size = 24, color = "#000", style }) {
  const code = glyphs[name];
  return <Text style={[{ fontFamily: "ionicons", fontSize: size, lineHeight: size, color }, style]}>{code ? String.fromCodePoint(code) : "?"}</Text>;
}
export const MaterialCommunityIcons = () => null;
export default { Ionicons, MaterialCommunityIcons };
