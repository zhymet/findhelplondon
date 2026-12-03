// Pure functions (no React Native imports) so they are easy to test.
// Text is never built here: functions return { key, params } messages that
// the screens translate (see i18n/index.js), so every language works.

export const DEFAULT_STALE_HOURS = 8;     // shelters can change their own
export const STALE_HOUR_CHOICES = [4, 8, 12, 24];
export const FEW_BEDS = 3;               // this many or fewer = "a few left" (yellow)

export const BED_TYPES = ['all', 'men', 'women', 'youth', 'family', 'queer'];

const msg = (key, params) => ({ key, params });

// ---------- Who is asking? ----------

export const wantsQueerSpace = a => a.queer === 'yes' || a.gender === 'nonbinary';
const isGroup = a => a.group === 'group';
const isFamily = a => isGroup(a) && a.family === 'yes';
const hasKids = a => isFamily(a) && a.kids === 'yes';

// ---------- Who can use this listing? ----------

// A place shows only if the person meets its rules, or the place hasn't said
// (null / missing = "not listed, ask"). Skipped questions never hide anything,
// except "Who needs help?", which defaults to "Just me".
export function matches(listing, answers = {}) {
    const a = answers;
    const extras = a.extras || [];

    if (a.need && !offersNeed(listing, a.need)) return false;

    // Violence shelters only appear when someone says they're not safe,
    // or when they skipped the "need" question and want to see everything.
    if (listing.serves?.violenceSurvivors && !extras.includes('unsafe') && a.need) return false;

    if (extras.includes('pet') && listing.pets === false) return false;

    const s = listing.serves;
    if (!s) return true;
    const isShelter = listing.category === 'shelter';

    // Group rules only make sense for places to sleep.
    if (isShelter) {
        if (hasKids(a)) {
            if (s.families === false) return false;
        } else if (isFamily(a)) {
            if (listing.couples === false && s.families !== true) return false;
        } else if (isGroup(a)) {
            if (s.singles === false) return false; // family-only place, not a family
        } else {
            if (s.singles === false) return false; // just me (the default)
        }
    }

    // Age. Under 16: shelters must say they take under-16s; a guess isn't safe.
    if (a.age === 'under16') {
        if (isShelter && !(s.minAge != null && s.minAge < 16)) return false;
        if (!isShelter && s.minAge != null && s.minAge >= 16) return false;
    }
    if (a.age === '16to17' && s.minAge != null && s.minAge > 17) return false;
    if (a.age === '16to17' && s.maxAge != null && s.maxAge < 16) return false;
    if (a.age === '18to24' && s.maxAge != null && s.maxAge < 18) return false;
    if (a.age === '25plus' && s.maxAge != null && s.maxAge < 25) return false;

    // Gender. Men and women only see places that take them.
    // Non-binary and "prefer not to say" see everything, clearly labelled.
    if ((a.gender === 'man' || a.gender === 'woman') && s.genders
        && !s.genders.includes('any') && !s.genders.includes(a.gender)) {
        return false;
    }

    return true;
}

function offersNeed(listing, need) {
    const offers = listing.offers || [];
    if (need === 'warmth') return offers.includes('warmth') || offers.includes('bed');
    return offers.includes(need);
}

// ---------- Notes on each card ----------

export function flagsFor(listing, answers = {}) {
    const a = answers;
    const flags = [];
    const s = listing.serves || {};
    const extras = a.extras || [];
    const isShelter = listing.category === 'shelter';

    if (listing.access === 'coordinated-access') flags.push(msg('flag.coordinated'));
    if (listing.access === 'referral') flags.push(msg('flag.referral'));
    if (listing.access === 'walk-in') flags.push(msg('flag.walkin'));

    if (s.queer === 'specific') flags.push(msg('flag.queerSpecific'));
    if (s.queer === 'affirming') flags.push(msg('flag.queerAffirming'));
    if (s.allGenders) flags.push(msg('flag.allGenders'));

    if (s.minAge != null && s.maxAge != null) flags.push(msg('flag.ages', { min: s.minAge, max: s.maxAge }));
    else if (s.minAge != null) flags.push(msg('flag.agesMin', { min: s.minAge }));
    else if (s.maxAge != null) flags.push(msg('flag.agesUnder', { n: s.maxAge + 1 }));

    if (s.genders?.length === 1 && s.genders[0] === 'woman') flags.push(msg('flag.forWomen'));
    if (s.genders?.length === 1 && s.genders[0] === 'man') flags.push(msg('flag.forMen'));
    if (s.indigenous) flags.push(msg('flag.indigenous'));

    if (isShelter) {
        if (hasKids(a) && s.families) flags.push(msg('flag.families'));
        if (isFamily(a) && !hasKids(a)) flags.push(msg(listing.couples ? 'flag.couplesYes' : 'flag.couplesAsk'));
        if (isGroup(a) && !isFamily(a)) flags.push(msg('flag.groupAsk'));
        if (extras.includes('pet')) flags.push(msg(listing.pets ? 'flag.petsYes' : 'flag.petsAsk'));
    }

    if (listing.requirements?.length) {
        flags.push({ key: 'flag.needs', listKeys: listing.requirements.map(r => 'req.' + r) });
    }
    return flags;
}

// ---------- Results ----------

export function findListings(listings, answers = {}, hiddenIds = [], now = Date.now()) {
    const visible = listings.filter(l => !hiddenIds.includes(l.id) && matches(l, answers));
    const unsafe = (answers.extras || []).includes('unsafe');
    const queer = wantsQueerSpace(answers);

    // Keep the default order (so shelters that share beds don't push others
    // down), except: safety first, 2SLGBTQIA+ spaces first for those who want
    // them, full and closed places last, services after shelters.
    const rank = l => {
        let r = 0;
        if (unsafe && !l.serves?.violenceSurvivors && l.id !== 'reach-out') r += 20;
        if (queer && l.serves?.queer === 'specific') r -= 3;
        else if (queer && (l.serves?.queer === 'affirming' || l.serves?.allGenders)) r -= 2;
        const tone = availability(l, now, answers).tone;
        if (tone === 'full') r += 1;
        if (tone === 'closed') r += 3;
        if (l.category === 'service') r += 5;
        return r;
    };
    return visible
        .map((l, i) => ({ l, i }))
        .sort((x, y) => rank(x.l) - rank(y.l) || x.i - y.i)
        .map(x => x.l);
}

// How many listings are in each category (for the browse list).
export function countByCategory(listings, categories) {
    const counts = {};
    for (const c of categories) counts[c.value] = listings.filter(l => offersNeed(l, c.value) && !l.serves?.violenceSurvivors).length;
    return counts;
}

// ---------- Beds ----------

export function staleHours(capacity) {
    return capacity?.staleAfterHours || DEFAULT_STALE_HOURS;
}

export function isStale(capacity, now = Date.now()) {
    if (!capacity?.updatedAt) return true;
    return now - capacity.updatedAt > staleHours(capacity) * 60 * 60 * 1000;
}

export function timeAgo(timestamp, now = Date.now()) {
    const mins = Math.max(0, Math.round((now - timestamp) / 60000));
    if (mins < 1) return msg('time.justNow');
    if (mins < 60) return msg('time.min', { n: mins });
    return msg('time.hr', { n: Math.round(mins / 60) });
}

// Which bed types fit this person? null = all of them.
export function bedTypesFor(answers = {}) {
    const a = answers;
    if (hasKids(a)) return ['family'];
    if (!a.gender || a.gender === 'unsaid') return null;
    const types = ['all'];
    if (a.gender === 'man') types.push('men');
    if (a.gender === 'woman') types.push('women');
    if (wantsQueerSpace(a)) types.push('queer');
    if (a.age === '16to17' || a.age === '18to24') types.push('youth');
    return types;
}

// Open beds as a number, using bed types when the shelter splits them.
export function openBeds(capacity, answers = {}) {
    if (capacity?.mode !== 'exact') return null;
    if (!capacity.byType?.length) return Number(capacity.value) || 0;
    const fit = bedTypesFor(answers);
    return capacity.byType
        .filter(b => !fit || fit.includes(b.type))
        .reduce((sum, b) => sum + (Number(b.count) || 0), 0);
}

// What to show about a place right now.
// Returns { tone, msg, updatedAt?, byType? }
//   tone: 'open' (green) | 'few' (yellow) | 'full' (red) | 'closed' (red)
//         | 'unknown' (gray) | 'none' (services: no badge)
// Rule: anything we can't vouch for says "call ahead". Never "0", never "open".
export function availability(listing, now = Date.now(), answers = {}) {
    if (listing.closure) {
        return { tone: 'closed', msg: listing.closure.note ? msg('avail.closedNote', { note: listing.closure.note }) : msg('avail.closed') };
    }
    const c = listing.capacity;
    if (listing.category !== 'shelter') return { tone: 'none', msg: null };
    if (!c || c.mode === 'none') return { tone: 'unknown', msg: msg('avail.notShared') };
    if (isStale(c, now)) return { tone: 'unknown', msg: msg('avail.stale') };

    const base = { updatedAt: c.updatedAt, byType: c.mode === 'exact' ? c.byType : null };
    const strained = !!c.strained; // shelter chose "show as a few left"

    if (c.mode === 'status') {
        if (c.value === 'full') return { ...base, tone: 'full', msg: msg('avail.full') };
        return { ...base, tone: strained ? 'few' : 'open', msg: msg(strained ? 'avail.few' : 'avail.open') };
    }
    if (c.mode === 'range') {
        if (c.value === 'full') return { ...base, tone: 'full', msg: msg('avail.full') };
        if (c.value === 'few' || strained) return { ...base, tone: 'few', msg: msg('avail.few') };
        return { ...base, tone: 'open', msg: msg('avail.plenty') };
    }
    if (c.mode === 'exact') {
        const n = openBeds(c, answers);
        const forYou = !!c.byType?.length && !!bedTypesFor(answers);
        if (n <= 0) return { ...base, tone: 'full', msg: msg('avail.full') };
        const tone = strained || n <= FEW_BEDS ? 'few' : 'open';
        return { ...base, tone, msg: msg(forYou ? 'avail.forYou' : 'avail.count', { n }) };
    }
    return { tone: 'unknown', msg: msg('avail.notShared') };
}

// Admin overview: beds known to be open right now (exact counts only).
export function openBedTotal(listings, now = Date.now()) {
    return listings.reduce((sum, l) => {
        const c = l.capacity;
        if (c?.mode === 'exact' && !isStale(c, now) && !l.closure) return sum + openBeds(c);
        return sum;
    }, 0);
}
