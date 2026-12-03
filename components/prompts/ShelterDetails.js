import { View, Text, ScrollView, Linking } from 'react-native';

import Button from '../Button.js';
import Badge from '../Badge.js';
import { availability, flagsFor } from '../../logic/matching.js';
import { useT, useTx } from '../../i18n/index.js';
import style from '../../style.js';

const callNumber = number => Linking.openURL('tel:' + number.replace(/[^0-9+,]/g, ''));
const openMap = address =>
    Linking.openURL('https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(address + ', London, ON'));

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
                <Text style={[style.body, { marginTop: 8 }]}>{listing.hours}</Text>
                {listing.accessNote && <Text style={[style.body, { marginTop: 8 }]}>{listing.accessNote}</Text>}
                {needs && <Text style={style.notice}>{needs}</Text>}
                {flags.length > 0 && <Text style={[style.small, { marginTop: 8 }]}>{flags.map(tx).join(' · ')}</Text>}

                {listing.hideAddress
                    ? <Text style={style.notice}>{t('details.addressHidden')}</Text>
                    : listing.address && <Text style={[style.body, { marginTop: 8 }]}>{listing.address}</Text>
                }

                {listing.phones.map(p =>
                    <Button key={p.number} primary
                        text={t('details.call', { label: p.label, number: p.number.replace(',', ' ext ') })}
                        onPress={() => callNumber(p.number)} />
                )}
                {listing.address && !listing.hideAddress &&
                    <Button text={t('details.directions')} onPress={() => openMap(listing.address)} />
                }
                {listing.category === 'shelter' &&
                    <Button text={t('details.hide')} onPress={() => props.hide(listing.id)} />
                }
                <Button text={t('details.report')} onPress={props.report} />
                <Button text={t('common.close')} onPress={props.close} />

                <Text style={[style.small, { marginTop: 8 }]}>
                    {t('details.source', { source: listing.source, date: listing.lastChecked })}
                </Text>
            </ScrollView>
        </View>
    );
};
