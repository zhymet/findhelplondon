import { View, Text } from 'react-native';

import { useLang, describeAvailability } from '../i18n/index.js';
import style, { palette } from '../style.js';

// Bed / open-closed status as a pill with a coloured dot.
//   green  = space        yellow = a few left
//   red    = full/closed  gray   = unknown or not updated
const TONES = {
    open: { fg: palette.open, bg: palette.openBg, dot: '#2E8B3E' },
    few: { fg: palette.few, bg: palette.fewBg, dot: '#C9A100' },
    full: { fg: palette.full, bg: palette.fullBg, dot: '#C0392B' },
    closed: { fg: palette.full, bg: palette.fullBg, dot: '#C0392B' },
    unknown: { fg: palette.unknown, bg: palette.unknownBg, dot: '#8A8577' },
};

export default ({ avail }) => {
    const { lang } = useLang();
    if (!avail || avail.tone === 'none') return null;
    const tone = TONES[avail.tone] || TONES.unknown;
    return (
        <View style={[style.pill, { backgroundColor: tone.bg }]}>
            <View style={[style.pillDot, { backgroundColor: tone.dot }]} />
            <Text style={[style.pillText, { color: tone.fg }]}>{describeAvailability(lang, avail)}</Text>
        </View>
    );
}
