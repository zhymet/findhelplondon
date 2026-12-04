import { ScrollView, Text, View } from 'react-native';

import Button from '../components/Button.js';
import CategoryButton from '../components/CategoryButton.js';
import LogoMark from '../components/LogoMark.js';
import { CATEGORY_ICONS } from '../data/icons.js';
import CATEGORIES from '../data/categories.js';
import { countByCategory } from '../logic/matching.js';
import { useT, useLang, LANGUAGES, isTranslated } from '../i18n/index.js';
import style from '../style.js';

// Language switch, help-seeker entry points, browse list, staff links.
// In a real release, staff, volunteers and admins would sign in.
export default (props) => {
    const t = useT();
    const { lang, setLang } = useLang();
    const counts = countByCategory(props.listings, CATEGORIES);

    return (
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
            <View style={[style.buttonRow, { justifyContent: 'flex-end' }]} accessibilityLabel={t('home.language')}>
                {LANGUAGES.map(l =>
                    <Button key={l} text={t('lang.' + l)} selected={lang === l} onPress={() => setLang(l)}
                        style={{ minHeight: 40, paddingVertical: 6 }} textStyle={{ fontSize: 15 }} />
                )}
            </View>
            {!isTranslated(lang) && <Text style={style.notice}>{t('lang.frSoon')}</Text>}

            <View style={style.brandRow}>
                <LogoMark size={40} />
                <Text style={style.header}>{t('app.title')}</Text>
            </View>
            <Text style={[style.body, { textAlign: 'center', marginBottom: 20 }]}>{t('home.tagline')}</Text>

            <Button primary text={t('home.needHelp')} onPress={props.startQuestions} />
            {props.hasSavedSearch && <Button text={t('home.savedSearch')} onPress={props.openSavedSearch} />}
            <Button text={t('home.showAll')} onPress={props.showAll} />

            <Text style={style.subtitle}>{t('home.browse')}</Text>
            {CATEGORIES.map(c =>
                <CategoryButton key={c.value} icon={CATEGORY_ICONS[c.value]} label={t('cat.' + c.value)} description={t('catDesc.' + c.value)}
                    countLabel={t('home.places', { n: counts[c.value] })} onPress={() => props.browse(c.value)} />
            )}

            <Text style={style.link} onPress={props.suggest}>{t('home.suggest')}</Text>

            <Text style={style.subtitle}>{t('home.notYou')}</Text>
            <Button text={t('home.volunteer')} onPress={() => props.go('volunteer')} />
            <Button text={t('home.staff')} onPress={() => props.go('shelter')} />
            <Button text={t('home.admin')} onPress={() => props.go('admin')} />

            <Text style={style.notice}>{t('home.notice')}</Text>
        </ScrollView>
    );
}
