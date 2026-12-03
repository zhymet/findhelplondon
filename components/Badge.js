import { Text } from 'react-native';

import { useLang, describeAvailability } from '../i18n/index.js';
import style from '../style.js';

// Coloured bed / open-closed badge.
//   green  = space        yellow = a few left
//   red    = full/closed  gray   = unknown or not updated
const BADGE_STYLES = {
    open: style.badgeOpen,
    few: style.badgeFew,
    full: style.badgeFull,
    closed: style.badgeFull,
    unknown: style.badgeUnknown,
};

export default ({ avail }) => {
    const { lang } = useLang();
    if (!avail || avail.tone === 'none') return null;
    return <Text style={[style.badge, BADGE_STYLES[avail.tone]]}>{describeAvailability(lang, avail)}</Text>;
}
