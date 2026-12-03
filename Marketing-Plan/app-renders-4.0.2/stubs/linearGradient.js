import React from "react";
import { View } from "react-native";
export function LinearGradient({ colors = [], start, end, style, children, ...rest }) {
  const s = start || { x: 0.5, y: 0 }, e = end || { x: 0.5, y: 1 };
  const deg = Math.round((Math.atan2(e.x - s.x, -(e.y - s.y)) * 180) / Math.PI);
  return <View {...rest} style={[style, { backgroundImage: `linear-gradient(${deg}deg, ${colors.join(", ")})` }]}>{children}</View>;
}
export default LinearGradient;
