import { useState } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';

import Button from '../Button.js';
import MultiSelect from '../MultiSelect.js';
import CATEGORIES from '../../data/categories.js';
import { useT } from '../../i18n/index.js';
import style, { palette } from '../../style.js';

const inputStyle = {
    borderWidth: 2, borderColor: palette.border, borderRadius: 12, padding: 10,
    fontSize: 17, marginVertical: 6, color: palette.text,
};

const EMPTY = {
    name: '', kinds: [], address: '', phone: '', website: '', hours: '',
    whoFor: '', note: '', fromOrganization: false, contact: '',
};

// Anyone can tell us about a place or service that isn't in the app.
// It goes to the admin team, who check it before adding it.
export default (props) => {
    const t = useT();
    const [form, setForm] = useState(EMPTY);
    const [sent, setSent] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const set = (field, value) => setForm({ ...form, [field]: value });

    const submit = async () => {
        if (!form.name.trim()) { setError(t('suggest.needName')); return; }
        setSending(true);
        setError('');
        try {
            await props.send(form);
            setSent(true);
        } catch (sendError) {
            console.error('Failed to send suggestion.', sendError);
            setError(t('suggest.error'));
        } finally {
            setSending(false);
        }
    };

    if (sent) {
        return (
            <View style={style.prompt}>
                <Text style={style.promptText}>{t('suggest.thanks')}</Text>
                <Button text={t('common.close')} onPress={props.close} />
            </View>
        );
    }

    const field = (key, labelKey, extra = {}) =>
        <TextInput style={inputStyle} value={form[key]} onChangeText={v => set(key, v)}
            placeholder={t(labelKey)} accessibilityLabel={t(labelKey)} {...extra} />;

    return (
        <View style={style.prompt}>
            <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={style.promptText}>{t('suggest.title')}</Text>
                <Text style={style.small}>{t('suggest.intro')}</Text>

                {field('name', 'suggest.name', { maxLength: 200 })}
                <Text style={style.small}>{t('suggest.kinds')}</Text>
                <MultiSelect value={form.kinds} onChange={v => set('kinds', v)}
                    options={CATEGORIES.map(c => ({ value: c.value, label: t('cat.' + c.value) }))} />
                {field('address', 'suggest.address', { maxLength: 300 })}
                {field('phone', 'suggest.phone', { keyboardType: 'phone-pad', maxLength: 60 })}
                {field('website', 'suggest.website', { autoCapitalize: 'none', keyboardType: 'url', maxLength: 300 })}
                {field('hours', 'suggest.hours', { maxLength: 300 })}
                {field('whoFor', 'suggest.whoFor', { maxLength: 500 })}
                {field('note', 'suggest.note', { multiline: true, maxLength: 1000, style: [inputStyle, { minHeight: 70 }] })}

                <Button text={(form.fromOrganization ? '✓ ' : '') + t('suggest.fromOrg')}
                    selected={form.fromOrganization} textStyle={{ fontSize: 17 }}
                    onPress={() => set('fromOrganization', !form.fromOrganization)} />
                {field('contact', 'suggest.contact', { autoCapitalize: 'none', maxLength: 200 })}
                <Text style={style.small}>{t('suggest.anonymous')}</Text>

                {error !== '' && <Text accessibilityRole="alert" style={style.notice}>{error}</Text>}
                <Button primary text={sending ? t('suggest.sending') : t('suggest.send')}
                    disabled={sending} onPress={submit} />
                <Button text={t('common.cancel')} onPress={props.close} />
            </ScrollView>
        </View>
    );
}
