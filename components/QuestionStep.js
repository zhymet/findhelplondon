import { View, Text } from 'react-native';

import Button from './Button.js';
import { optionKey } from '../data/questions.js';
import { useT } from '../i18n/index.js';
import style from '../style.js';

// One question with big tappable answers.
// Single-choice questions move on as soon as you tap.
// Multi-choice questions toggle, then you press "Next".
//
// onChange(value) saves the answer and returns the updated answers, which are
// passed to onNext so the next question is picked from the new answers.
export default (props) => {
    const t = useT();
    const { question, value } = props;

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
            <Text style={style.question}>{t('q.' + question.id)}</Text>
            {question.note && <Text style={[style.small, { textAlign: 'center', marginTop: -10, marginBottom: 10 }]}>{t(question.note)}</Text>}
            {question.options.map(option =>
                <Button
                    key={option}
                    text={t(optionKey(question, option))}
                    selected={isSelected(option)}
                    onPress={() => choose(option)}
                />
            )}
            {question.multi &&
                <Button text={t('finder.next')} primary onPress={() => props.onNext()} />
            }
        </View>
    );
}
