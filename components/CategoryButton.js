import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import style, { palette } from '../style.js';

// One row in the "Browse" list: name, a one-line description, and a count.
export default (props) => {
    const [pressed, setPressed] = useState(false);
    return (
        <Pressable
            onPress={props.onPress}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            accessibilityRole="button"
            accessibilityLabel={`${props.label}, ${props.countLabel}. ${props.description}`}
            style={[style.card, { flexDirection: 'row', alignItems: 'center' }, pressed && { backgroundColor: palette.openBg }]}
        >
            <View style={{ flex: 1 }}>
                <Text style={style.cardTitle}>{props.label}</Text>
                <Text style={style.small}>{props.description}</Text>
            </View>
            <Text style={[style.small, { marginLeft: 8 }]}>{props.countLabel}</Text>
        </Pressable>
    );
}
