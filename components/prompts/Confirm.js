import { View, Text } from 'react-native';

import Button from '../Button.js';
import style from '../../style.js';

// Generic yes/no prompt (like DeleteItem in the original project).
export default (props) => {
    return (
        <View style={style.prompt}>
            <Text style={style.promptText}>{props.message}</Text>
            {props.detail && <Text style={[style.small, { textAlign: 'center' }]}>{props.detail}</Text>}
            <View style={style.buttonRow}>
                <Button onPress={props.yes} text={props.yesText || 'Yes'} primary style={{ flex: 1 }} />
                <Button onPress={props.no} text={props.noText || 'No'} style={{ flex: 1 }} />
            </View>
        </View>
    );
};
