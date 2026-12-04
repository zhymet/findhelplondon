import { View, Text, Pressable } from 'react-native';

import Button from './Button.js';
import { optionKey } from '../data/questions.js';
import { useT, useLang, hasText } from '../i18n/index.js';
import style from '../style.js';

// "Your filters" header on the results screen: one chip per answer, each with
// an ✕ to remove it, plus Edit (back to the questions) and Clear all.
export default (props) => {
    const t = useT();
    const { lang } = useLang();
    const { questions, answers } = props;
    // Chips can have a shorter label than the answer button
    const chipLabel = (q, v) => {
        const short = `chip.${q.id}.${v}`;
        return t(hasText(lang, short) ? short : optionKey(q, v));
    };

    // One chip per answer; multi-answer questions get one chip per value.
    const chips = [];
    for (const q of questions) {
        const v = answers[q.id];
        if (v === undefined) continue;
        if (q.multi) (v || []).forEach(one => chips.push({ id: q.id, value: one, label: chipLabel(q, one) }));
        else chips.push({ id: q.id, value: v, label: chipLabel(q, v) });
    }

    return (
        <View style={{ marginBottom: 6 }}>
            <Text style={style.subtitle}>{t('results.filters')}</Text>
            {chips.length === 0 && <Text style={style.small}>{t('results.noFilters')}</Text>}
            <View style={style.chipRow}>
                {chips.map(c =>
                    <View key={c.id + c.value} style={style.chip}>
                        <Text style={style.chipText}>{c.label}</Text>
                        <Pressable onPress={() => props.remove(c.id, c.value)} hitSlop={10}
                            accessibilityRole="button" accessibilityLabel={t('results.remove', { label: c.label })}>
                            <Text style={style.chipX}>✕</Text>
                        </Pressable>
                    </View>
                )}
            </View>
            <View style={style.buttonRow}>
                <Button text={t('results.edit')} onPress={props.edit} style={{ flex: 1 }} textStyle={{ fontSize: 17 }} />
                {chips.length > 0 &&
                    <Button text={t('results.clear')} onPress={props.clear} style={{ flex: 1 }} textStyle={{ fontSize: 17 }} />}
            </View>
        </View>
    );
}
