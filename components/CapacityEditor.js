import { useState } from 'react';
import { View, Text } from 'react-native';

import Button from './Button.js';
import Badge from './Badge.js';
import { availability, BED_TYPES, STALE_HOUR_CHOICES, DEFAULT_STALE_HOURS, FEW_BEDS } from '../logic/matching.js';
import { useT } from '../i18n/index.js';
import style from '../style.js';

const MODES = [
    { value: 'none', label: "Don't share" },
    { value: 'status', label: 'Open / full' },
    { value: 'range', label: 'Rough range' },
    { value: 'exact', label: 'Exact count' },
];
const STATUS_VALUES = [{ value: 'open', label: 'Open' }, { value: 'full', label: 'Full' }];
const RANGE_VALUES = [{ value: 'plenty', label: 'Plenty' }, { value: 'few', label: 'A few' }, { value: 'full', label: 'Full' }];

const defaultValue = m => (m === 'status' ? 'open' : m === 'range' ? 'few' : m === 'exact' ? 0 : undefined);

// Lets a verified shelter choose how much to share, and update it in a tap.
export default (props) => {
    const t = useT();
    const { listing } = props;
    const c = listing.capacity;
    const [mode, setMode] = useState(c.mode);
    const [value, setValue] = useState(c.value ?? defaultValue(c.mode));
    const [byType, setByType] = useState(c.byType || null);
    const [strained, setStrained] = useState(!!c.strained);
    const [staleAfter, setStaleAfter] = useState(c.staleAfterHours || DEFAULT_STALE_HOURS);

    const pickMode = m => { setMode(m); setValue(defaultValue(m)); if (m !== 'exact') setByType(null); };

    const draft = {
        mode, value, strained, staleAfterHours: staleAfter,
        byType: mode === 'exact' ? byType : null,
    };
    const preview = availability({ ...listing, capacity: { ...draft, updatedAt: Date.now() } });

    const save = () => props.onSave(mode === 'none'
        ? { mode: 'none', updatedAt: null, strained: false, staleAfterHours: staleAfter, byType: null }
        : { ...draft, updatedAt: Date.now() });

    // ---- Bed types ----
    const toggleType = type => {
        const list = byType || [];
        setByType(list.some(b => b.type === type) ? list.filter(b => b.type !== type) : [...list, { type, count: 0 }]);
    };
    const setCount = (type, delta) =>
        setByType(byType.map(b => b.type === type ? { ...b, count: Math.max(0, b.count + delta) } : b));

    const choices = options =>
        <View style={style.buttonRow}>
            {options.map(o =>
                <Button key={o.value} text={o.label} selected={value === o.value}
                    onPress={() => setValue(o.value)} style={{ flex: 1 }} />
            )}
        </View>;

    const counter = (label, count, onMinus, onPlus) =>
        <View style={[style.row, { justifyContent: 'center' }]} key={label}>
            <Text style={[style.body, { flex: 1 }]}>{label}</Text>
            <Button text="−" onPress={onMinus} style={{ width: 56 }} />
            <Text style={[style.title, { marginHorizontal: 12, minWidth: 30, textAlign: 'center' }]}>{count}</Text>
            <Button text="+" onPress={onPlus} style={{ width: 56 }} />
        </View>;

    return (
        <View>
            <Text style={style.subtitle}>Live availability (optional)</Text>
            <Text style={style.small}>People will see:</Text>
            <Badge avail={mode === 'none' ? availability({ ...listing, capacity: { mode: 'none' } }) : preview} />

            <View style={[style.buttonRow, { marginTop: 8 }]}>
                {MODES.map(m =>
                    <Button key={m.value} text={m.label} selected={mode === m.value}
                        onPress={() => pickMode(m.value)} textStyle={{ fontSize: 16 }} />
                )}
            </View>

            {mode === 'status' && choices(STATUS_VALUES)}
            {mode === 'range' && choices(RANGE_VALUES)}

            {mode === 'exact' && !byType &&
                counter('Open beds', value, () => setValue(Math.max(0, value - 1)), () => setValue(value + 1))
            }
            {mode === 'exact' &&
                <View>
                    <Button text={byType ? 'Stop splitting by bed type' : 'Split by bed type'}
                        onPress={() => setByType(byType ? null : [])} textStyle={{ fontSize: 16 }} />
                    {byType &&
                        <View>
                            <Text style={style.small}>Pick the kinds of beds you have, then count each:</Text>
                            <View style={style.buttonRow}>
                                {BED_TYPES.map(type =>
                                    <Button key={type} text={t('bedType.' + type)} selected={byType.some(b => b.type === type)}
                                        onPress={() => toggleType(type)} textStyle={{ fontSize: 15 }} />
                                )}
                            </View>
                            {byType.map(b => counter(t('bedType.' + b.type), b.count, () => setCount(b.type, -1), () => setCount(b.type, 1)))}
                        </View>
                    }
                    <Text style={style.small}>{FEW_BEDS} or fewer open beds show as "a few left" (yellow).</Text>
                </View>
            }

            {(mode === 'status' || mode === 'exact') &&
                <Button
                    text={(strained ? '✓ ' : '') + "Show as 'a few left' anyway (we're stretched)"}
                    selected={strained} onPress={() => setStrained(!strained)} textStyle={{ fontSize: 16 }} />
            }

            {mode !== 'none' &&
                <View>
                    <Text style={[style.small, { marginTop: 8 }]}>
                        If we don't update for this long, switch to "call ahead" (gray):
                    </Text>
                    <View style={style.buttonRow}>
                        {STALE_HOUR_CHOICES.map(h =>
                            <Button key={h} text={`${h} hours`} selected={staleAfter === h}
                                onPress={() => setStaleAfter(h)} textStyle={{ fontSize: 15 }} />
                        )}
                    </View>
                </View>
            }

            <Button primary text={mode === 'none' ? 'Stop sharing' : 'Save update'} onPress={save} />
        </View>
    );
}
