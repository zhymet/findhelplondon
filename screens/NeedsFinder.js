import { useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';

import Icon from '../components/Icon.js';
import ProgressDots from '../components/ProgressDots.js';
import QuestionStep from '../components/QuestionStep.js';
import { visibleQuestions, tidyAnswers } from '../data/questions.js';
import { useT } from '../i18n/index.js';
import style from '../style.js';

// Asks a few optional questions, one at a time, then shows results.
// Questions that don't matter are skipped (e.g. nobody looking for legal help
// is asked about their family). Answers are saved on the phone only.
export default (props) => {
    const t = useT();
    const { answers } = props;
    const [step, setStep] = useState(0);

    const questions = visibleQuestions(props.questions, answers);
    const question = questions[Math.min(step, questions.length - 1)];

    const done = latest => props.onDone(tidyAnswers(props.questions, latest));

    const setAnswer = value => {
        const latest = { ...answers, [question.id]: value };
        props.setAnswers(latest);
        return latest;
    };

    // Work out "next" from the answers as they will be after this tap,
    // since one answer can add or remove later questions.
    const next = (latest = answers) => {
        const upcoming = visibleQuestions(props.questions, latest);
        const here = upcoming.findIndex(q => q.id === question.id);
        if (here + 1 < upcoming.length) setStep(here + 1);
        else done(latest);
    };

    const back = () => {
        if (step === 0) props.onBack();
        else setStep(step - 1);
    };

    return (
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
            {/* Back · progress · Skip */}
            <View style={style.finderBar}>
                <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('finder.back')}
                    hitSlop={8} style={style.finderLink}>
                    <Icon name="chevron-back" size={20} />
                    <Text style={style.finderLinkText}>{t('finder.back')}</Text>
                </Pressable>
                <ProgressDots total={questions.length} current={step} />
                <Pressable onPress={() => next()} accessibilityRole="button" accessibilityLabel={t('finder.skip')}
                    hitSlop={8} style={[style.finderLink, { justifyContent: 'flex-end' }]}>
                    <Text style={style.finderLinkText}>{t('finder.skip')}</Text>
                </Pressable>
            </View>

            <QuestionStep
                key={question.id}
                question={question}
                value={answers[question.id]}
                onChange={setAnswer}
                onNext={next}
                isLast={step >= questions.length - 1}
            />

            <View style={style.reassure}>
                <Icon name="lock-closed-outline" size={17} color="#5A4A00" />
                <Text style={style.reassureText}>{t('finder.reassure')}</Text>
            </View>
            <Text style={[style.link, { marginTop: 6 }]} onPress={() => done(answers)}>{t('finder.showAll')}</Text>
        </ScrollView>
    );
}
