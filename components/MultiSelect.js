import { View } from 'react-native';

import Button from './Button.js';
import style from '../style.js';

// A wrap of toggle buttons. options = [{ value, label }], value = array.
export default (props) => {
    const value = props.value || [];
    const toggle = v =>
        props.onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v]);

    return (
        <View style={style.buttonRow}>
            {props.options.map(o =>
                <Button
                    key={o.value}
                    text={(value.includes(o.value) ? '✓ ' : '') + o.label}
                    selected={value.includes(o.value)}
                    onPress={() => toggle(o.value)}
                    textStyle={{ fontSize: 16 }}
                />
            )}
        </View>
    );
}
