// Admin and volunteer accounts, stored in Supabase.
//
// Sign-up sends the person's details with supabase.auth.signUp(). Supabase
// emails them a confirmation link (through the SMTP sender set up in the
// Supabase dashboard), and the database trigger in supabase/accounts.sql
// copies the details into public.admins or public.volunteers as 'pending'.
// An approved admin then approves or declines them on the admin page.
//
// Only the publishable key is used here. Approvals go through database
// functions that check the caller is an approved admin.

import { supabase } from './supabase.js';

export const MIN_PASSWORD_LENGTH = 8;

export const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim());

function requireSupabase() {
    if (!supabase) throw new Error('Accounts need Supabase. Add your keys to .env and restart Expo.');
    return supabase;
}

// Turn Supabase auth errors into something a person can act on.
export function friendlyAuthError(error) {
    const message = error?.message || '';
    const code = error?.code || '';
    if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
        return 'Please confirm your email first with the code we emailed you.';
    }
    if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
        return 'That email and password don\'t match an account.';
    }
    if (code === 'over_email_send_rate_limit' || /rate limit/i.test(message)) {
        return 'Too many emails were sent just now. Please wait a few minutes and try again.';
    }
    if (code === 'weak_password' || /password should/i.test(message)) {
        return `Choose a stronger password (at least ${MIN_PASSWORD_LENGTH} characters).`;
    }
    if (/database error saving new user/i.test(message)) {
        return 'Your details could not be saved. Check every answer and try again. '
            + '(If this keeps happening, supabase/accounts.sql may not have been run yet.)';
    }
    if (code === 'otp_expired' || /token has expired or is invalid/i.test(message)) {
        return 'That code is wrong or has expired. Ask for a new email and try again.';
    }
    return message || 'Something went wrong. Please try again.';
}

async function signUp(email, password, data) {
    const { data: result, error } = await requireSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: { data },
    });
    if (error) throw new Error(friendlyAuthError(error));
    // Supabase hides whether an email is already registered: it returns a
    // user with no identities and sends no email.
    if (result.user && Array.isArray(result.user.identities) && result.user.identities.length === 0) {
        throw new Error('There is already an account with that email. Sign in instead.');
    }
    // With "Confirm email" turned on there is no session until they click the link.
    return { needsConfirmation: !result.session };
}

export function signUpAdmin({ email, password, name, workplace, listingId }) {
    return signUp(email, password, {
        account_type: 'admin',
        name: name.trim(),
        workplace,
        listing_id: workplace === 'shelter' ? listingId : null,
    });
}

export function signUpVolunteer({ email, password, ...form }) {
    return signUp(email, password, {
        account_type: 'volunteer',
        name: form.name.trim(),
        phone: (form.phone || '').trim(),
        area: (form.area || '').trim(),
        is_adult: !!form.isAdult,
        can_offer: form.canOffer || [],
        has_licence: !!form.hasLicence,
        has_vehicle: !!form.hasVehicle,
        has_check: !!form.hasCheck,
        availability: form.availability || [],
        skills: form.skills || [],
        languages: (form.languages || '').trim(),
        // Whatever they typed in the "other" boxes
        other: {
            offer: (form.otherOffer || '').trim(),
            skills: (form.otherSkills || '').trim(),
        },
        experience: (form.experience || '').trim(),
    });
}

// Shelter / service staff: signing up claims their listing.
export function signUpStaff({ email, password, name, jobTitle, phone, listingId }) {
    return signUp(email, password, {
        account_type: 'staff',
        name: name.trim(),
        job_title: (jobTitle || '').trim(),
        phone: (phone || '').trim(),
        listing_id: listingId,
    });
}

export async function signIn({ email, password }) {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
        const friendly = new Error(friendlyAuthError(error));
        // Lets the sign-in form offer "Enter your code" instead.
        friendly.notConfirmed = error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message || '');
        throw friendly;
    }
    return data.user;
}

export async function signOut() {
    const { error } = await requireSupabase().auth.signOut();
    if (error) throw error;
}

export async function resendConfirmation(email) {
    const { error } = await requireSupabase().auth.resend({ type: 'signup', email: email.trim() });
    if (error) throw new Error(friendlyAuthError(error));
}

// The "Confirm signup" email contains a code ({{ .Token }} in the Supabase
// email template). Typing it here confirms the email and signs them in.
export async function verifyEmailCode(email, code) {
    const { error } = await requireSupabase().auth.verifyOtp({
        email: email.trim(),
        token: code.replace(/\s/g, ''),
        type: 'email',
    });
    if (error) throw new Error(friendlyAuthError(error));
}

// ---- Rows from the database, in the shape the screens use ----

export function mapAdmin(row) {
    return {
        id: row.id,
        email: row.email,
        name: row.name,
        workplace: row.workplace,
        listingId: row.listing_id ?? null,
        status: row.status,
        reviewedBy: row.reviewed_by ?? null,
        reviewedAt: row.reviewed_at ? Date.parse(row.reviewed_at) : null,
        createdAt: Date.parse(row.created_at),
    };
}

export function mapVolunteer(row) {
    const other = row.other || {};
    return {
        id: row.id,
        email: row.email,
        name: row.name,
        phone: row.phone || '',
        contact: row.phone || row.email,
        area: row.area || '',
        isAdult: row.is_adult,
        canOffer: row.can_offer || [],
        hasLicence: row.has_licence,
        hasVehicle: row.has_vehicle,
        hasCheck: row.has_check,
        checkVerified: row.check_verified,
        availability: row.availability || [],
        skills: row.skills || [],
        languages: row.languages || '',
        otherOffer: other.offer || '',
        otherSkills: other.skills || '',
        experience: row.experience || '',
        status: row.status,
        createdAt: Date.parse(row.created_at),
    };
}

export function mapStaff(row) {
    return {
        id: row.id,
        email: row.email,
        name: row.name,
        jobTitle: row.job_title || '',
        phone: row.phone || '',
        listingId: row.listing_id,
        status: row.status,
        createdAt: Date.parse(row.created_at),
    };
}

const tableMissing = error => error?.code === 'PGRST205' || error?.code === '42P01';

// The signed-in person's own admin, volunteer and staff rows (any may be null).
// tablesMissing = accounts.sql hasn't been run yet.
export async function loadMyAccount(userId) {
    const db = requireSupabase();
    const [adminResult, volunteerResult, staffResult] = await Promise.all([
        db.from('admins').select('*').eq('id', userId).maybeSingle(),
        db.from('volunteers').select('*').eq('id', userId).maybeSingle(),
        db.from('staff').select('*').eq('id', userId).maybeSingle(),
    ]);
    if ([adminResult, volunteerResult, staffResult].some(r => tableMissing(r.error))) {
        return { admin: null, volunteer: null, staff: null, tablesMissing: true };
    }
    for (const r of [adminResult, volunteerResult, staffResult]) if (r.error) throw r.error;
    return {
        admin: adminResult.data ? mapAdmin(adminResult.data) : null,
        volunteer: volunteerResult.data ? mapVolunteer(volunteerResult.data) : null,
        staff: staffResult.data ? mapStaff(staffResult.data) : null,
        tablesMissing: false,
    };
}

// ---- Admin page (only approved admins can see these rows) ----

export async function loadAdmins() {
    const { data, error } = await requireSupabase().from('admins').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(mapAdmin);
}

export async function loadVolunteers() {
    const { data, error } = await requireSupabase().from('volunteers').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(mapVolunteer);
}

export async function loadStaff() {
    const { data, error } = await requireSupabase().from('staff').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(mapStaff);
}

async function rpc(name, args) {
    const { data, error } = await requireSupabase().rpc(name, args);
    if (error) throw error;
    return data;
}

export const reviewAdmin = async (id, decision) =>
    mapAdmin(await rpc('review_admin', { target: id, decision }));

export const reviewVolunteer = async (id, decision) =>
    mapVolunteer(await rpc('review_volunteer', { target: id, decision }));

export const confirmVolunteerCheck = async id =>
    mapVolunteer(await rpc('confirm_volunteer_check', { target: id }));

export const reviewStaff = async (id, decision) =>
    mapStaff(await rpc('review_staff', { target: id, decision }));

// ---- Shelter staff (approved staff of that listing only) ----

export const setListingCapacity = (listingId, capacity) =>
    rpc('staff_set_capacity', { listing: listingId, new_capacity: capacity });

export const setListingClosure = (listingId, closure) =>
    rpc('staff_set_closure', { listing: listingId, new_closure: closure });
