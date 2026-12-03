import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import Button from '../components/Button.js';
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
            <ProgressDots total={questions.length} current={step} />

            <QuestionStep
                key={question.id}
                question={question}
                value={answers[question.id]}
                onChange={setAnswer}
                onNext={next}
            />

            <Button text={t('finder.skip')} onPress={() => next()} />
            <Button text={t('finder.showAll')} onPress={() => done(answers)} />
            <Text style={style.link} onPress={back}>{t('finder.back')}</Text>
        </ScrollView>
    );
}
