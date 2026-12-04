// What volunteers can offer. Add new kinds here.
// Every offer goes to verified shelters and services, never to people
// seeking help directly, for everyone's safety.
//
//   needsCheck   - admin must have seen a police Vulnerable Sector Check
//   needsLicence - volunteer must say they have a valid driver's licence
//   overflow     - for shelters that are full: staff decide whether a guest
//                  is safe to refer before asking the volunteer
export const OFFER_TYPES = [
    { value: 'transport', label: 'Rides / transportation', needsCheck: true, needsLicence: true },
    { value: 'shelter', label: 'A place to stay (spare room or bed)', needsCheck: true, overflow: true },
    { value: 'showers', label: 'Use of a shower or laundry', needsCheck: true, overflow: true },
    { value: 'food', label: 'Food or meals', needsCheck: false },
    { value: 'clothing', label: 'Clothing or blankets', needsCheck: false },
    { value: 'other', label: 'Something else', needsCheck: false },
];

// Extra skills a volunteer can list at sign-up. Shelters see these on offers.
export const SKILLS = [
    { value: 'first-aid', label: 'First aid / CPR' },
    { value: 'naloxone', label: 'Naloxone trained' },
    { value: 'mental-health', label: 'Mental health training' },
    { value: 'languages', label: 'Speaks other languages' },
    { value: 'cooking', label: 'Cooking for groups' },
    { value: 'repairs', label: 'Repairs / trades' },
    { value: 'haircuts', label: 'Haircuts' },
    { value: 'paperwork', label: 'Help with forms / ID' },
    { value: 'tech', label: 'Phones / tech help' },
];

// Basic background questions. Kept short on purpose: only ask what a shelter
// needs to decide whether to work with someone. Never ask for SIN, health
// information or ID numbers in the app.
export const AVAILABILITY = [
    { value: 'weekday-day', label: 'Weekdays' },
    { value: 'weekday-evening', label: 'Weekday evenings' },
    { value: 'weekend', label: 'Weekends' },
    { value: 'overnight', label: 'Overnight' },
    { value: 'emergency', label: 'Last-minute / emergencies' },
];

export const labelFor = (list, value) => list.find(i => i.value === value)?.label || value;
export const offerTypeLabel = value => labelFor(OFFER_TYPES, value);
export const isOverflowOffer = type => !!OFFER_TYPES.find(o => o.value === type)?.overflow;

// One-line summary of a volunteer's skills (for admin and shelter screens).
export function skillSummary(volunteer) {
    if (!volunteer) return '';
    let parts = (volunteer.skills || []).map(s => labelFor(SKILLS, s));
    if (volunteer.languages) parts = parts.map(p => p === 'Speaks other languages' ? `Speaks ${volunteer.languages}` : p);
    if (volunteer.otherSkills) parts.push(volunteer.otherSkills);
    return parts.join(', ');
}

// "Rides / transportation, Something else: bike repairs"
export const offerSummary = volunteer => (volunteer?.canOffer || [])
    .map(v => v === 'other' && volunteer.otherOffer ? `${offerTypeLabel(v)}: ${volunteer.otherOffer}` : offerTypeLabel(v))
    .join(', ');

// Offer lifecycle:
//   pending  -> submitted by a volunteer, waiting for an admin
//   approved -> visible to verified shelters and services
//   accepted -> a shelter has taken it and will coordinate with the volunteer
//   done     -> finished
//   declined -> rejected by an admin

export const VOLUNTEER_STATUS_LABELS = {
    pending: 'Waiting for admin approval',
    approved: 'Approved',
    declined: 'Not approved',
};

export const OFFER_STATUS_LABELS = {
    pending: 'Waiting for admin review',
    approved: 'Visible to shelters',
    accepted: 'Accepted by a shelter',
    done: 'Done',
    declined: 'Not approved',
};

// Why can't this volunteer offer this type? Returns a reason, or null if they can.
export function offerBlockedReason(volunteer, type) {
    if (!volunteer || volunteer.status !== 'approved') return 'Your account needs admin approval first.';
    const t = OFFER_TYPES.find(o => o.value === type);
    if (t?.needsLicence && !volunteer.hasLicence) return "Rides need a valid driver's licence.";
    if (t?.needsCheck && !volunteer.checkVerified) {
        return volunteer.hasCheck
            ? 'This needs a Vulnerable Sector Check. Yours is waiting for an admin to confirm it.'
            : 'This needs a police Vulnerable Sector Check that an admin has seen.';
    }
    return null;
}

export const canSubmitOffer = (volunteer, type) => offerBlockedReason(volunteer, type) === null;

// Sign-up form validation. Returns a list of problems (empty = OK).
export function signUpProblems(form) {
    const problems = [];
    if (!form.name?.trim()) problems.push('Add your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email?.trim() || '')) problems.push('Add a valid email address.');
    if ((form.password || '').length < 8) problems.push('Choose a password of at least 8 characters.');
    if (!form.isAdult) problems.push('Volunteers must be 18 or older.');
    if (!form.canOffer?.length) problems.push('Pick at least one thing you can offer.');
    if (form.canOffer?.includes('other') && !form.otherOffer?.trim()) problems.push('Say what else you can offer.');
    return problems;
}

// Does this volunteer need the check question at sign-up?
export const needsCheckQuestion = canOffer =>
    canOffer.some(v => OFFER_TYPES.find(o => o.value === v)?.needsCheck);
