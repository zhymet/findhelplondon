import Ionicons from '@expo/vector-icons/Ionicons';

import { palette } from '../style.js';

// Small line icons (Ionicons, included with Expo). Decorative: the text next
// to an icon always says the same thing, so screen readers skip the icon.
export default ({ name, size = 20, color = palette.accent, style }) =>
    <Ionicons name={name} size={size} color={color} style={style}
        accessible={false} importantForAccessibility="no" />;
