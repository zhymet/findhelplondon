// Which icon goes with each kind of help and each answer.
// Names are Ionicons: https://icons.expo.fyi (filter by Ionicons).

export const CATEGORY_ICONS = {
    bed: 'bed-outline',
    warmth: 'flame-outline',
    food: 'restaurant-outline',
    hygiene: 'water-outline',
    clothing: 'shirt-outline',
    medical: 'medkit-outline',
    mental: 'heart-outline',
    recovery: 'leaf-outline',
    work: 'briefcase-outline',
    legal: 'document-text-outline',
    transport: 'bus-outline',
    dropin: 'cafe-outline',
    support: 'chatbubbles-outline',
};

// Answers that get an icon. Ages and identities are left as plain text.
export const ANSWER_ICONS = {
    'group.alone': 'person-outline',
    'group.group': 'people-outline',
    'family.yes': 'home-outline',
    'family.no': 'people-outline',
    'kids.yes': 'happy-outline',
    'kids.no': 'person-outline',
    'queer.yes': 'heart-outline',
    'queer.no': 'ellipse-outline',
    'extras.unsafe': 'shield-outline',
    'extras.pet': 'paw-outline',
};

export const answerIcon = (question, value) =>
    question.id === 'need' ? CATEGORY_ICONS[value] : ANSWER_ICONS[`${question.id}.${value}`];
