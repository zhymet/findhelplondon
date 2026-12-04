import { View, Text, ScrollView } from 'react-native';

import Button from '../Button.js';
import Badge from '../Badge.js';
import Icon from '../Icon.js';
import { availability, flagsFor } from '../../logic/matching.js';
import { useT, useTx } from '../../i18n/index.js';
import style, { palette } from '../../style.js';

import { callNumber, openMap } from '../../lib/contact.js';

// Full details for one listing, with call / directions / hide / report buttons.
export default (props) => {
    const t = useT();
    const tx = useTx();
    const { listing, answers } = props;
    if (!listing) return null;

    const avail = availability(listing, Date.now(), answers);
    const flags = flagsFor(listing, answers).filter(f => f.key !== 'flag.needs');
    const needs = listing.requirements?.length
        ? t('details.needs', { list: listing.requirements.map(r => t('req.' + r)).join(', ') })
        : null;
    const byType = avail.byType?.length
        ? t('details.beds', { list: avail.byType.map(b => `${t('bedType.' + b.type)} ${b.count}`).join(' · ') })
        : null;

    return (
        <View style={style.prompt}>
            <ScrollView>
                <Text style={style.promptText}>{listing.name}</Text>

                <Badge avail={avail} />
                {byType && <Text style={[style.small, { marginTop: 4 }]}>{byType}</Text>}
                {!!listing.hours &&
                    <View style={[style.iconLine, { marginTop: 10 }]}>
                        <Icon name="time-outline" size={18} />
                        <Text style={[style.iconLineText, { color: palette.text, fontSize: 17 }]}>{listing.hours}</Text>
                    </View>
                }
                {!listing.hideAddress && listing.address &&
                    <View style={style.iconLine}>
                        <Icon name="location-outline" size={18} />
                        <Text style={[style.iconLineText, { color: palette.text, fontSize: 17 }]}>{listing.address}</Text>
                    </View>
                }
                {flags.length > 0 &&
                    <View style={style.flagRow}>
                        {flags.map(f => <Text key={f.key} style={style.flag}>{tx(f)}</Text>)}
                    </View>
                }
                {listing.accessNote && <Text style={[style.body, { marginTop: 10 }]}>{listing.accessNote}</Text>}
                {needs && <Text style={style.notice}>{needs}</Text>}
                {listing.hideAddress && <Text style={style.notice}>{t('details.addressHidden')}</Text>}
                <View style={{ height: 6 }} />

                {listing.phones.map(p =>
                    <Button key={p.number} primary icon="call-outline"
                        text={t('details.call', { label: p.label, number: p.number.replace(',', ' ext ') })}
                        onPress={() => callNumber(p.number)} />
                )}
                {listing.address && !listing.hideAddress &&
                    <Button icon="navigate-outline" text={t('details.directions')} onPress={() => openMap(listing.address)} />
                }
                {listing.category === 'shelter' &&
                    <Button icon="eye-off-outline" text={t('details.hide')} onPress={() => props.hide(listing.id)} />
                }
                <Button icon="flag-outline" text={t('details.report')} onPress={props.report} />
                <Button text={t('common.close')} onPress={props.close} />

                <Text style={[style.small, { marginTop: 8 }]}>
                    {t('details.source', { source: listing.source, date: listing.lastChecked })}
                </Text>
            </ScrollView>
        </View>
    );
};
