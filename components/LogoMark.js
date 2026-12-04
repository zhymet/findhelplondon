import { View } from 'react-native';

import Icon from './Icon.js';
import style from '../style.js';

// The app's mark: a moon in a rounded green square.
export default ({ size = 30 }) =>
    <View style={[style.logoMark, { width: size, height: size, borderRadius: size * 0.3 }]}>
        <Icon name="moon" size={size * 0.55} color="#FFFFFF" />
    </View>;
