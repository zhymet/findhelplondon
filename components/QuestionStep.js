import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';

import Button from './Button.js';
import Icon from './Icon.js';
import { optionKey } from '../data/questions.js';
import { answerIcon } from '../data/icons.js';
import { useT, useLang, hasText } from '../i18n/index.js';
import style, { palette } from '../style.js';

// One answer: icon, text, and a chevron (or a tick for multi-choice).
function Choice({ icon, text, selected, multi, onPress }) {
    const [pressed, setPressed] = useState(false);
    return (
        <Pressable onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}
            accessibilityRole={multi ? 'checkbox' : 'button'}
            accessibilityState={multi ? { checked: selected } : { selected }}
            style={[style.choice, selected && style.choiceSelected, pressed && style.choicePressed]}>
            {icon && <View style={style.iconTile}><Icon name={icon} size={22} /></View>}
            <Text style={style.choiceText}>{text}</Text>
            {multi
                ? <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={24}
                    color={selected ? palette.accent : palette.borderStrong} />
                : <Icon name="chevron-forward" size={20} color={selected ? palette.accent : palette.borderStrong} />
            }
        </Pressable>
    );
}

// One question with big tappable answers.
// Single-choice questions move on as soon as you tap.
// Multi-choice questions toggle, then you press the button underneath.
//
// onChange(value) saves the answer and returns the updated answers, which are
// passed to onNext so the next question is picked from the new answers.
export default (props) => {
    const t = useT();
    const { lang } = useLang();
    const { question, value } = props;
    const hintKey = `q.${question.id}.hint`;

    const isSelected = optionValue =>
        question.multi ? (value || []).includes(optionValue) : value === optionValue;

    const choose = optionValue => {
        if (question.multi) {
            let current = value || [];
            let next = current.includes(optionValue)
                ? current.filter(v => v !== optionValue)
                : [...current, optionValue];
            props.onChange(next);
        } else {
            const latest = props.onChange(optionValue);
            props.onNext(latest);
        }
    };

    return (
        <View>
            <Text style={style.question} accessibilityRole="header">{t('q.' + question.id)}</Text>
            {hasText(lang, hintKey) && <Text style={style.questionHint}>{t(hintKey)}</Text>}
            {question.note && <Text style={style.questionHint}>{t(question.note)}</Text>}
            {question.options.map(option =>
                <Choice
                    key={option}
                    icon={answerIcon(question, option)}
                    text={t(optionKey(question, option))}
                    selected={isSelected(option)}
                    multi={question.multi}
                    onPress={() => choose(option)}
                />
            )}
            {question.multi &&
                <Button text={props.isLast ? t('finder.done') : t('finder.next')} primary
                    style={{ marginTop: 12 }} onPress={() => props.onNext()} />
            }
        </View>
    );
}
