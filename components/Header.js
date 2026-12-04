import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import LogoMark from './LogoMark.js';
import { useT } from '../i18n/index.js';
import style, { palette } from '../style.js';

const SCREENS = [
    { id: 'home', label: 'menu.home' },
    { id: 'finder', label: 'menu.findHelp' },
    { id: 'results', label: 'menu.results' },
    { id: 'shelter', label: 'menu.shelter' },
    { id: 'volunteer', label: 'menu.volunteer' },
    { id: 'admin', label: 'menu.admin' },
];

export default function Header({ screen, onNavigate }) {
    const t = useT();
    const [menuOpen, setMenuOpen] = useState(false);

    const navigate = target => {
        setMenuOpen(false);
        onNavigate(target);
    };

    return (
        <View style={style.appHeader}>
            <View style={style.appHeaderBar}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(menuOpen ? 'menu.close' : 'menu.open')}
                    accessibilityState={{ expanded: menuOpen }}
                    onPress={() => setMenuOpen(open => !open)}
                    style={style.menuToggle}
                >
                    {menuOpen
                        ? <Text style={style.menuToggleText}>×</Text>
                        : <View style={style.hamburger}>
                            <View style={style.hamburgerLine} />
                            <View style={style.hamburgerLine} />
                            <View style={style.hamburgerLine} />
                        </View>
                    }
                </Pressable>
                <View style={style.appHeaderBrand}>
                    <LogoMark size={26} />
                    <Text style={style.appHeaderTitle}>{t('app.title')}</Text>
                </View>
            </View>
            {menuOpen && (
                <View style={style.menuList}>
                    {SCREENS.map(item => (
                        <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: screen === item.id }}
                            onPress={() => navigate(item.id)}
                            style={[
                                style.menuItem,
                                screen === item.id && style.menuItemSelected,
                            ]}
                        >
                            <Text style={[
                                style.menuItemText,
                                screen === item.id && { color: palette.accent },
                            ]}>
                                {t(item.label)}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
}
