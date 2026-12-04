import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';

import Icon from './Icon.js';
import style, { palette } from '../style.js';

// A titled section with a count that can be folded away.
// Hidden entirely when it's empty, unless `showEmpty` is set.
export default ({ title, count, startOpen = true, showEmpty = false, children }) => {
    const [open, setOpen] = useState(startOpen);
    if (!showEmpty && count === 0) return null;
    return (
        <View>
            <Pressable onPress={() => setOpen(!open)} style={style.sectionHeader}
                accessibilityRole="button" accessibilityState={{ expanded: open }}
                accessibilityLabel={`${title}${count !== undefined ? `, ${count}` : ''}`}>
                <Text style={style.sectionTitle}>{title}</Text>
                {count !== undefined && <Text style={style.countPill}>{count}</Text>}
                <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={palette.muted} />
            </Pressable>
            {open && children}
        </View>
    );
}
