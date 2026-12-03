import { useState } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';

import Button from '../Button.js';
import { useT } from '../../i18n/index.js';
import style, { palette } from '../../style.js';

export const REPORT_REASONS = ['closed', 'hours', 'phone', 'address', 'rules', 'other'];

// Anyone can report wrong info. Reports go to the admin team's panel.
// Nothing about the person is attached.
export default (props) => {
    const t = useT();
    const [reason, setReason] = useState();
    const [note, setNote] = useState('');
    const [sent, setSent] = useState(false);

    if (sent) {
        return (
            <View style={style.prompt}>
                <Text style={style.promptText}>{t('report.thanks')}</Text>
                <Button text={t('common.close')} onPress={props.close} />
            </View>
        );
    }

    return (
        <View style={style.prompt}>
            <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={style.promptText}>{t('report.title', { name: props.listing?.name })}</Text>
                {REPORT_REASONS.map(r =>
                    <Button key={r} text={t('report.' + r)} selected={reason === r}
                        onPress={() => setReason(r)} textStyle={{ fontSize: 17 }} />
                )}
                <TextInput
                    style={{ borderWidth: 2, borderColor: palette.border, borderRadius: 12, padding: 10, fontSize: 17, minHeight: 70, marginVertical: 8, color: palette.text }}
                    multiline value={note} onChangeText={setNote} placeholder={t('report.note')} />
                <Text style={style.small}>{t('report.anonymous')}</Text>
                <Button primary text={t('report.send')} disabled={!reason}
                    onPress={() => { props.send({ reason, note: note.trim() }); setSent(true); }} />
                <Button text={t('common.cancel')} onPress={props.close} />
            </ScrollView>
        </View>
    );
}
