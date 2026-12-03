// Every kind of help the app knows about. Used for the "Browse" list on the
// home screen AND as the answers to the first question, so they always match.
// A listing belongs to a category when its `offers` includes the value.
// Names and descriptions are in i18n/en.js as cat.<value> and catDesc.<value>.
//
// `askAboutPerson`: after picking this, ask about the person (group, age,
// identity, safe space). Other categories skip straight to "Anything else?".

const CATEGORIES = [
    { value: 'bed', askAboutPerson: true },
    { value: 'warmth', askAboutPerson: true },
    { value: 'food' },
    { value: 'hygiene' },
    { value: 'clothing' },
    { value: 'medical' },
    { value: 'mental' },
    { value: 'recovery', askAboutPerson: true },
    { value: 'work' },
    { value: 'legal' },
    { value: 'transport' },
    { value: 'dropin', askAboutPerson: true },
    { value: 'support' },
];

export default CATEGORIES;

// Should the questions about the person be asked?
// Yes if they skipped the need question, or picked a need where it matters.
export const asksAboutPerson = need =>
    !need || !!CATEGORIES.find(c => c.value === need)?.askAboutPerson;
