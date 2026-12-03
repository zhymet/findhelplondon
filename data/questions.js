// The questions are data, not screens: add, remove or reorder them here
// without touching any component. Every question can be skipped.
// Text lives in i18n/en.js as q.<id> and q.<id>.<value>
// (the first question's answers use the category names, cat.<value>).
//
// `showIf(answers)` hides a question when it doesn't matter.
// Skipped questions mean "no filter", except group, which defaults to "Just me".

import CATEGORIES, { asksAboutPerson } from './categories.js';

const aboutPerson = a => asksAboutPerson(a.need);

export default [
    {
        id: 'need',
        options: CATEGORIES.map(c => c.value),
        labelPrefix: 'cat.',
    },
    {
        id: 'group',
        showIf: aboutPerson,
        options: ['alone', 'group'],
    },
    {
        id: 'family',
        showIf: a => aboutPerson(a) && a.group === 'group',
        options: ['yes', 'no'],
    },
    {
        id: 'kids',
        showIf: a => aboutPerson(a) && a.group === 'group' && a.family === 'yes',
        options: ['yes', 'no'],
    },
    {
        id: 'age',
        showIf: aboutPerson,
        options: ['under16', '16to17', '18to24', '25plus'],
    },
    {
        id: 'gender',
        showIf: aboutPerson,
        options: ['man', 'woman', 'nonbinary', 'unsaid'],
        note: 'q.gender.note',
    },
    {
        id: 'queer',
        // Non-binary people are shown 2SLGBTQIA+ spaces first anyway.
        showIf: a => aboutPerson(a) && a.gender !== 'nonbinary',
        options: ['yes', 'no'],
    },
    {
        id: 'extras',
        multi: true,
        options: ['unsafe', 'pet'],
    },
];

// The questions to show, given the answers so far.
export const visibleQuestions = (questions, answers) =>
    questions.filter(q => !q.showIf || q.showIf(answers));

// Text key for an answer, e.g. ('age', '16to17') -> 'q.age.16to17'
export const optionKey = (question, value) =>
    question.labelPrefix ? question.labelPrefix + value : `q.${question.id}.${value}`;

// Drop answers to questions that are no longer shown (e.g. "kids" after
// switching from "More than one person" back to "Just me").
export function tidyAnswers(questions, answers) {
    const shown = visibleQuestions(questions, answers).map(q => q.id);
    const tidy = {};
    for (const [k, v] of Object.entries(answers)) {
        if (shown.includes(k) && v !== undefined && !(Array.isArray(v) && v.length === 0)) tidy[k] = v;
    }
    return tidy;
}
