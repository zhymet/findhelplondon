import { View } from 'react-native';

import { useT } from '../i18n/index.js';
import style from '../style.js';

// "Question 2 of 5" shown as short bars.
export default (props) => {
    const t = useT();
    let dots = [];
    for (let i = 0; i < props.total; i++) {
        dots.push(<View key={i} style={[style.dot, i <= props.current && style.dotActive]} />);
    }
    return (
        <View style={style.progress} accessible accessibilityLabel={t('finder.progress', { n: props.current + 1, total: props.total })}>
            {dots}
        </View>
    );
}
