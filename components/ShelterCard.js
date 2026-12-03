import { View, Text, Pressable } from 'react-native';

import Badge from './Badge.js';
import { availability, flagsFor } from '../logic/matching.js';
import { useTx } from '../i18n/index.js';
import style from '../style.js';

// One listing in the results list. Tap it to open the details prompt.
export default (props) => {
    const tx = useTx();
    const { listing, answers } = props;
    const avail = availability(listing, Date.now(), answers);
    const flags = flagsFor(listing, answers);

    return (
        <Pressable style={style.card} onPress={() => props.onPress(listing)} accessibilityRole="button">
            <Text style={style.cardTitle}>{listing.name}</Text>
            {listing.address && <Text style={style.small}>{listing.address}</Text>}
            <Text style={style.small}>{listing.hours}</Text>

            <Badge avail={avail} />

            {flags.length > 0 &&
                <View style={style.flagRow}>
                    {flags.map(f => <Text key={f.key} style={style.flag}>{tx(f)}</Text>)}
                </View>
            }
        </Pressable>
    );
}
