import { View, Text, FlatList, Linking } from 'react-native';

import Button from '../components/Button.js';
import FilterBar from '../components/FilterBar.js';
import ShelterCard from '../components/ShelterCard.js';
import { findListings, wantsQueerSpace } from '../logic/matching.js';
import { useT } from '../i18n/index.js';
import style from '../style.js';

// The list of matching places, with the person's filters at the top.
export default (props) => {
    const t = useT();
    const { listings, answers, hiddenIds } = props;
    const results = findListings(listings, answers, hiddenIds);
    const extras = answers.extras || [];
    const anyNeedsId = results.some(l => l.requirements?.includes('photoId'));

    const header = (
        <View>
            <FilterBar questions={props.questions} answers={answers}
                remove={props.removeFilter} edit={props.edit} clear={props.clear} />

            <Text style={style.title}>{t('results.count', { n: results.length })}</Text>

            {extras.includes('unsafe') &&
                <View style={style.notice}>
                    <Text style={style.body}>{t('results.unsafe')}</Text>
                    <Button primary text={t('results.call911')} onPress={() => Linking.openURL('tel:911')} />
                </View>
            }
            {answers.age === 'under16' && <Text style={style.notice}>{t('results.under16')}</Text>}
            {answers.gender === 'nonbinary' && <Text style={style.notice}>{t('results.nonbinary')}</Text>}
            {answers.gender !== 'nonbinary' && wantsQueerSpace(answers) && <Text style={style.small}>{t('results.queerFirst')}</Text>}
            {anyNeedsId && <Text style={style.small}>{t('results.idTip')}</Text>}
            {hiddenIds.length > 0 &&
                <Text style={style.link} onPress={props.unhideAll}>{t('results.showHidden', { n: hiddenIds.length })}</Text>
            }
        </View>
    );

    const footer = (
        <View style={{ marginBottom: 30 }}>
            <Text style={style.small}>{t('results.nothingFits')}</Text>
            <Button text={t('results.changeAnswers')} onPress={props.edit} />
            <Button text={t('common.home')} onPress={props.home} />
        </View>
    );

    return (
        <FlatList
            style={style.scrollView}
            contentContainerStyle={style.screen}
            data={results}
            keyExtractor={item => item.id}
            renderItem={({ item }) =>
                <ShelterCard listing={item} answers={answers} onPress={props.showDetails} />
            }
            ListHeaderComponent={header}
            ListFooterComponent={footer}
        />
    );
}
