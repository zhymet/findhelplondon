import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';

import Badge from './Badge.js';
import Icon from './Icon.js';
import { availability, flagsFor } from '../logic/matching.js';
import { callNumber, openMap } from '../lib/contact.js';
import { useT, useTx } from '../i18n/index.js';
import style from '../style.js';

// Small raised button on a card (Call, Directions).
function CardAction({ icon, text, onPress, label }) {
    const [pressed, setPressed] = useState(false);
    return (
        <Pressable onPress={onPress} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}
            accessibilityRole="button" accessibilityLabel={label || text}
            style={[style.cardAction, pressed && style.cardActionPressed]}>
            <Icon name={icon} size={17} />
            <Text style={style.cardActionText}>{text}</Text>
        </Pressable>
    );
}

// One listing in the results list. Tap it to open the details prompt.
export default (props) => {
    const t = useT();
    const tx = useTx();
    const { listing, answers } = props;
    const avail = availability(listing, Date.now(), answers);
    const flags = flagsFor(listing, answers);
    const phone = listing.phones?.[0];
    const showAddress = listing.address && !listing.hideAddress;

    return (
        <Pressable style={style.card} onPress={() => props.onPress(listing)} accessibilityRole="button">
            <Text style={style.cardTitle}>{listing.name}</Text>
            <Badge avail={avail} />

            {listing.address &&
                <View style={style.iconLine}>
                    <Icon name="location-outline" size={16} />
                    <Text style={style.iconLineText}>{listing.address}</Text>
                </View>
            }
            {!!listing.hours &&
                <View style={style.iconLine}>
                    <Icon name="time-outline" size={16} />
                    <Text style={style.iconLineText}>{listing.hours}</Text>
                </View>
            }

            {flags.length > 0 &&
                <View style={style.flagRow}>
                    {flags.map(f => <Text key={f.key} style={style.flag}>{tx(f)}</Text>)}
                </View>
            }

            {(phone || showAddress) &&
                <View style={style.cardActions}>
                    {phone && <CardAction icon="call-outline" text={t('card.call')}
                        label={t('details.call', { label: phone.label, number: phone.number.replace(',', ' ext ') })}
                        onPress={() => callNumber(phone.number)} />}
                    {showAddress && <CardAction icon="navigate-outline" text={t('details.directions')}
                        onPress={() => openMap(listing.address)} />}
                </View>
            }
        </Pressable>
    );
}
