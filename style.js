import { StyleSheet } from 'react-native';

export const MARGIN = 10;

// High contrast on purpose: people may be reading on old phones, in sunlight,
// with a cracked screen. Body text uses the system font for the same reason;
// the Bitcount font is kept for the app title only.
export const palette = {
    background: '#F4F1E8',
    surface: '#FFFFFF',
    text: '#1B1B1B',
    muted: '#4A4A4A',
    border: '#0B5D3B',
    accent: '#0B5D3B',
    accentText: '#FFFFFF',
    open: '#1E6B2A',
    openBg: '#E3F2E1',
    full: '#8A1F1F',
    fullBg: '#F8E1E1',
    few: '#5A4A00',
    fewBg: '#FBF0C9',
    unknown: '#3F3F3F',
    unknownBg: '#E4E2DC',
    notice: '#5A4A00',
    noticeBg: '#FBF0C9',
    danger: '#8A1F1F',
};

export default StyleSheet.create({
    app: {
        flex: 1,
        backgroundColor: palette.background,
    },
    scrollView: {
        flex: 1,
    },
    resultsScreen: {
        flex: 1,
    },
    bottomNavigation: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: palette.border,
        backgroundColor: palette.surface,
        paddingHorizontal: 2,
        paddingVertical: MARGIN / 2,
    },
    appHeader: {
        backgroundColor: palette.surface,
        borderBottomWidth: 1,
        borderBottomColor: palette.border,
        zIndex: 1,
    },
    appHeaderBar: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: MARGIN,
    },
    menuToggle: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
    },
    hamburger: {
        width: 24,
        gap: 5,
    },
    hamburgerLine: {
        height: 3,
        borderRadius: 2,
        backgroundColor: palette.accent,
    },
    menuToggleText: {
        fontSize: 32,
        lineHeight: 36,
        color: palette.accent,
    },
    appHeaderTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: '700',
        color: palette.text,
        textAlign: 'center',
        marginRight: 44,
    },
    menuList: {
        paddingHorizontal: MARGIN,
        paddingBottom: MARGIN,
    },
    menuItem: {
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: MARGIN,
        borderRadius: 8,
    },
    menuItemSelected: {
        backgroundColor: palette.openBg,
    },
    menuItemText: {
        fontSize: 17,
        color: palette.text,
    },
    screen: {
        flexGrow: 1,
        padding: MARGIN,
    },
    dataStatus: {
        fontSize: 14,
        lineHeight: 19,
        color: palette.notice,
        backgroundColor: palette.noticeBg,
        paddingHorizontal: MARGIN,
        paddingVertical: MARGIN / 2,
    },
    header: {
        fontSize: 28,
        fontFamily: 'Bitcount',
        color: palette.accent,
        textAlign: 'center',
        marginVertical: MARGIN,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: palette.text,
        marginVertical: MARGIN,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '700',
        color: palette.text,
        marginTop: MARGIN * 1.5,
        marginBottom: MARGIN / 2,
    },
    body: {
        fontSize: 18,
        lineHeight: 26,
        color: palette.text,
    },
    small: {
        fontSize: 15,
        lineHeight: 21,
        color: palette.muted,
    },
    notice: {
        fontSize: 15,
        lineHeight: 21,
        color: palette.notice,
        backgroundColor: palette.noticeBg,
        borderRadius: 12,
        padding: MARGIN,
        marginVertical: MARGIN,
    },

    // ---- Buttons (same pressed effect as the original project) ----
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        flexWrap: 'wrap',
    },
    button: {
        margin: MARGIN / 2,
        borderWidth: 1,
        borderBottomWidth: 4,
        borderRightWidth: 4,
        borderRadius: 12,
        borderColor: palette.border,
        backgroundColor: palette.surface,
        paddingVertical: 14,
        paddingHorizontal: 16,
        alignItems: 'center',
        minHeight: 52,
        justifyContent: 'center',
    },
    buttonPressed: {
        margin: MARGIN / 2,
        marginTop: MARGIN / 2 + 2,
        borderWidth: 1,
        borderBottomWidth: 2,
        borderRightWidth: 2,
        borderRadius: 12,
        borderColor: palette.border,
        backgroundColor: palette.openBg,
        paddingVertical: 14,
        paddingHorizontal: 16,
        alignItems: 'center',
        minHeight: 52,
        justifyContent: 'center',
    },
    buttonText: {
        fontSize: 20,
        fontWeight: '600',
        color: palette.text,
        textAlign: 'center',
    },
    primary: {
        backgroundColor: palette.accent,
    },
    primaryText: {
        color: palette.accentText,
    },
    selected: {
        backgroundColor: palette.openBg,
        borderColor: palette.open,
    },
    link: {
        fontSize: 17,
        color: palette.accent,
        textDecorationLine: 'underline',
        textAlign: 'center',
        padding: MARGIN,
    },

    // ---- Cards ----
    card: {
        backgroundColor: palette.surface,
        borderWidth: 2,
        borderColor: palette.border,
        borderRadius: 12,
        padding: MARGIN * 1.2,
        marginVertical: MARGIN / 2,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: palette.text,
    },
    badge: {
        alignSelf: 'flex-start',
        borderRadius: 8,
        paddingVertical: 4,
        paddingHorizontal: 8,
        marginTop: 6,
        fontSize: 15,
        fontWeight: '600',
        overflow: 'hidden',
    },
    badgeOpen: { color: palette.open, backgroundColor: palette.openBg },
    badgeFull: { color: palette.full, backgroundColor: palette.fullBg },
    badgeUnknown: { color: palette.unknown, backgroundColor: palette.unknownBg },
    badgeFew: { color: palette.few, backgroundColor: palette.fewBg },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        marginBottom: 6,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: palette.border,
        borderRadius: 16,
        paddingVertical: 6,
        paddingLeft: 12,
        paddingRight: 6,
        marginRight: 6,
        marginTop: 6,
        backgroundColor: palette.surface,
    },
    chipText: {
        fontSize: 15,
        color: palette.text,
    },
    chipX: {
        fontSize: 18,
        fontWeight: '700',
        color: palette.text,
        paddingHorizontal: 8,
    },
    flagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 6,
    },
    flag: {
        fontSize: 14,
        color: palette.muted,
        borderWidth: 1,
        borderColor: '#BDB8A8',
        borderRadius: 8,
        paddingVertical: 2,
        paddingHorizontal: 6,
        marginRight: 6,
        marginTop: 4,
    },

    // ---- Question flow ----
    progress: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginVertical: MARGIN,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginHorizontal: 5,
        borderWidth: 2,
        borderColor: palette.border,
    },
    dotActive: {
        backgroundColor: palette.accent,
    },
    question: {
        fontSize: 26,
        fontWeight: '700',
        color: palette.text,
        textAlign: 'center',
        marginVertical: MARGIN * 2,
    },

    // ---- Modal prompt (same look as the original project) ----
    prompt: {
        margin: MARGIN * 2,
        alignSelf: 'stretch',
        maxHeight: '85%',
        borderWidth: 2,
        borderRadius: 12,
        borderBottomWidth: 4,
        borderRightWidth: 4,
        borderColor: palette.border,
        backgroundColor: palette.surface,
        padding: MARGIN,
    },
    promptText: {
        margin: MARGIN,
        fontSize: 22,
        fontWeight: '700',
        color: palette.text,
        textAlign: 'center',
    },

    // ---- Admin / shelter tables ----
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    statusText: {
        fontSize: 15,
        fontWeight: '600',
    },
});
