import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import Icon from './Icon.js';

import style from '../style.js';

// Same press effect as the original project, plus:
//   primary  - filled button for the main action on a screen
//   selected - highlighted (for answer choices and toggles)
//   disabled - greyed out and not pressable
export default (props) => {

    const [isPressed, setIsPressed] = useState(false);
    const pressIn = () => setIsPressed(true);
    const pressOut = () => setIsPressed(false);

    let buttonStyle = isPressed ? style.buttonPressed : style.button;
    let buttonTextStyle = style.buttonText;

    if (props.primary) {
        buttonStyle = { ...buttonStyle, ...style.primary };
        buttonTextStyle = { ...buttonTextStyle, ...style.primaryText };
    }
    if (props.selected) buttonStyle = { ...buttonStyle, ...style.selected };
    if (props.disabled) buttonStyle = { ...buttonStyle, opacity: 0.4 };

    // Style overwrites
    buttonStyle = { ...buttonStyle, ...props.style };
    buttonTextStyle = { ...buttonTextStyle, ...props.textStyle };

    return (
        <Pressable
            style={buttonStyle}
            onPress={props.disabled ? undefined : props.onPress}
            onPressIn={pressIn}
            onPressOut={pressOut}
            accessibilityRole="button"
            accessibilityState={{ selected: !!props.selected, disabled: !!props.disabled }}
        >
            {props.icon
                ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={props.icon} size={20} color={buttonTextStyle.color} style={{ marginRight: 8 }} />
                    <Text style={[buttonTextStyle, { flexShrink: 1 }]}>{props.text}</Text>
                </View>
                : <Text style={buttonTextStyle}>{props.text}</Text>
            }
        </Pressable>
    );
}
