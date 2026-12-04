import { useState, useEffect } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';

import Button from '../components/Button.js';
import Section from '../components/Section.js';
import {
    SignInForm, CheckEmail, AccountNotice, EmailInput, PasswordInput, ErrorText,
    inputStyle, useAction,
} from '../components/AccountForms.js';
import { availability, isStale, openBedTotal } from '../logic/matching.js';
import { offerTypeLabel, offerSummary, skillSummary, labelFor, AVAILABILITY, VOLUNTEER_STATUS_LABELS } from '../data/volunteering.js';
import { adminOrgLabel, workplaceLabel, WORKPLACES } from '../data/admins.js';
import { isValidEmail, MIN_PASSWORD_LENGTH } from '../lib/accounts.js';
import { listingIdFromName } from '../lib/suggestions.js';
import MultiSelect from '../components/MultiSelect.js';
import CATEGORIES from '../data/categories.js';
import { translate } from '../i18n/index.js';
import { describeAvailability } from '../i18n/index.js';
import style, { palette } from '../style.js';

const REASON_LABELS = {
    closed: "It's closed or gone", hours: 'Wrong hours', phone: 'Wrong phone number',
    address: 'Wrong address', rules: "Wrong rules (who it's for, ID...)", other: 'Something else',
};

const when = ts => new Date(ts).toLocaleString();

// For the admin team: Fanshawe College project members, the City and police.
// Every action is recorded in the audit log with the admin's name and organization.
// (English only for now.)
export default (props) => {
    const { admin, listings, volunteers, offers, reports, auditLog } = props;
    const [reportError, setReportError] = useState('');
    const [updatingReportId, setUpdatingReportId] = useState();
    const [signOutError, setSignOutError] = useState('');
    const [reviewError, setReviewError] = useState('');
    const [reviewingId, setReviewingId] = useState();

    // ---- Not signed in as an approved admin ----
    if (!admin) {
        return (
            <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
                <AdminAccess {...props} />
            </ScrollView>
        );
    }

    const updateReport = async (id, status) => {
        setReportError('');
        setUpdatingReportId(id);
        try {
            await props.setReport(id, status);
        } catch (error) {
            console.error('Failed to update information report.', error);
            setReportError('Could not update the report. Please try again.');
        } finally {
            setUpdatingReportId(undefined);
        }
    };

    const signOut = async () => {
        setSignOutError('');
        try {
            await props.signOut();
        } catch (error) {
            console.error('Admin sign-out failed.', error);
            setSignOutError('Could not sign out. Please try again.');
        }
    };

    const review = async (id, action) => {
        setReviewError('');
        setReviewingId(id);
        try {
            await action();
        } catch (error) {
            console.error('Review failed.', error);
            setReviewError(error.message || 'Could not save that. Please try again.');
        } finally {
            setReviewingId(undefined);
        }
    };

    const listingName = id => listings.find(l => l.id === id)?.name || id;
    const adminTeam = props.adminTeam || [];
    const adminRequests = adminTeam.filter(a => a.status === 'pending');
    const approvedAdmins = adminTeam.filter(a => a.status === 'approved');
    const approvedVolunteers = volunteers.filter(v => v.status === 'approved');
    const openReports = reports.filter(r => r.status === 'open');
    const staffList = props.staffList || [];
    const claims = staffList.filter(x => x.status === 'pending');
    const approvedStaff = staffList.filter(x => x.status === 'approved');
    const waitingVolunteers = volunteers.filter(v => v.status === 'pending' || (v.hasCheck && !v.checkVerified && v.status === 'approved'));
    const waitingOffers = offers.filter(o => o.status === 'pending');
    const shelters = listings.filter(l => l.category === 'shelter');
    const sharing = shelters.filter(l => l.capacity.mode !== 'none');
    const stale = sharing.filter(l => isStale(l.capacity));
    const closed = listings.filter(l => l.closure);

    const openSuggestions = (props.suggestions || []).filter(x => x.status === 'open');
    const nothingWaiting = openSuggestions.length + adminRequests.length + openReports.length + claims.length + waitingVolunteers.length + waitingOffers.length === 0;

    return (
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
            <Text style={style.title}>Admin</Text>
            <Text style={style.small}>Signed in as {admin.name}
                {admin.org ? `, ${adminOrgLabel(admin.org)}` : ''}
            </Text>

            <View style={style.card}>
                <Text style={style.body}>Shelters sharing availability: {sharing.length} of {shelters.length}</Text>
                <Text style={style.body}>Exact open beds reported: {openBedTotal(listings)}</Text>
                <Text style={[style.body, stale.length > 0 && { color: palette.danger }]}>
                    Shared but out of date: {stale.length}
                </Text>
                <Text style={style.body}>Temporarily closed: {closed.length}</Text>
                <Text style={[style.body, openReports.length > 0 && { color: palette.danger }]}>
                    Open reports of wrong info: {openReports.length}
                </Text>
            </View>

            {props.reportsStatus === 'loading' && <Text style={style.small}>Loading reports…</Text>}
            {props.reportsStatus === 'error' &&
                <Text accessibilityRole="alert" style={style.notice}>
                    Reports could not be loaded. {props.reportsError}
                </Text>
            }
            {reportError !== '' && <Text accessibilityRole="alert" style={style.notice}>{reportError}</Text>}
            {props.accountsError ? <Text accessibilityRole="alert" style={style.notice}>
                Admin and volunteer accounts could not be loaded. {props.accountsError}
            </Text> : null}
            <ErrorText text={reviewError} />
            {props.reportsStatus === 'ready' && nothingWaiting &&
                <Text style={style.small}>Nothing waiting for review.</Text>
            }

            {/* ---- People asking to be admins ---- */}
            <Section title="Admin access requests" count={adminRequests.length} startOpen={true}>
                {adminRequests.map(a =>
                    <View key={a.id} style={style.card}>
                        <Text style={style.cardTitle}>{a.name}</Text>
                        <Text style={style.small}>Email: {a.email}</Text>
                        <Text style={style.small}>Works at: {workplaceLabel(a.workplace, a.listingId, listingName)}</Text>
                        <Text style={style.small}>Asked {when(a.createdAt)}</Text>
                        <Text style={style.small}>
                            Before approving, confirm with their workplace that they work there.
                        </Text>
                        {a.id === admin.id
                            ? <Text style={style.small}>Another admin has to review your own request.</Text>
                            : <View style={style.buttonRow}>
                                <Button primary text="Approve" style={{ flex: 1 }} disabled={reviewingId === a.id}
                                    onPress={() => review(a.id, () => props.reviewAdmin(a.id, 'approved'))} />
                                <Button text="Decline" style={{ flex: 1 }} disabled={reviewingId === a.id}
                                    onPress={() => review(a.id, () => props.reviewAdmin(a.id, 'declined'))} />
                            </View>
                        }
                    </View>
                )}
            </Section>

            {/* ---- Reports from the public ---- */}
            <Section title="Reports of wrong info" count={openReports.length} startOpen={true}>
                {openReports.map(r =>
                    <View key={r.id} style={style.card}>
                        <Text style={style.cardTitle}>{listingName(r.listingId)}</Text>
                        <Text style={style.body}>{REASON_LABELS[r.reason] || r.reason}</Text>
                        {r.note !== '' && <Text style={style.body}>"{r.note}"</Text>}
                        <Text style={style.small}>Reported {when(r.at)}</Text>
                        {r.localOnly
                            ? <Text style={style.notice}>
                                Not synced to Supabase; this report is only available in this app session.
                            </Text>
                            : <View style={style.buttonRow}>
                                <Button primary text="Fixed" style={{ flex: 1 }}
                                    disabled={updatingReportId === r.id}
                                    onPress={() => updateReport(r.id, 'fixed')} />
                                <Button text="Not a problem" style={{ flex: 1 }}
                                    disabled={updatingReportId === r.id}
                                    onPress={() => updateReport(r.id, 'dismissed')} />
                            </View>
                        }
                    </View>
                )}
            </Section>

            {/* ---- Places people told us about ---- */}
            {props.suggestionsError ? <Text accessibilityRole="alert" style={style.notice}>
                Suggestions could not be loaded. {props.suggestionsError}
            </Text> : null}
            <Section title="Suggested places" count={openSuggestions.length} startOpen={true}>
                {openSuggestions.map(x =>
                    <SuggestionCard key={x.id} suggestion={x} listings={listings} review={review}
                        busy={reviewingId === x.id} add={props.addSuggestion} dismiss={props.dismissSuggestion} />
                )}
            </Section>

            {/* ---- Shelter and service staff claiming a listing ---- */}
            <Section title="Listing claims" count={claims.length} startOpen={true}>
                {claims.map(x => {
                    const l = listings.find(item => item.id === x.listingId);
                    return (
                        <View key={x.id} style={style.card}>
                            <Text style={style.cardTitle}>{l?.name || x.listingId}</Text>
                            <Text style={style.small}>Claimed by: {x.name}{x.jobTitle ? `, ${x.jobTitle}` : ''}</Text>
                            <Text style={style.small}>Email: {x.email}{x.phone ? ` · Phone: ${x.phone}` : ''}</Text>
                            <Text style={style.small}>Asked {when(x.createdAt)}</Text>
                            <Text style={style.small}>
                                Before approving, call the organization's published number
                                {l?.phones[0] ? ` (${l.phones[0].number.replace(',', ' ext ')})` : ''} and
                                confirm this person works there.
                            </Text>
                            <View style={style.buttonRow}>
                                <Button primary text="Verify" style={{ flex: 1 }} disabled={reviewingId === x.id}
                                    onPress={() => review(x.id, () => props.reviewStaff(x.id, 'approved'))} />
                                <Button text="Reject" style={{ flex: 1 }} disabled={reviewingId === x.id}
                                    onPress={() => review(x.id, () => props.reviewStaff(x.id, 'declined'))} />
                            </View>
                        </View>
                    );
                })}
            </Section>

            {/* ---- Volunteers ---- */}
            <Section title="Volunteers" count={waitingVolunteers.length} startOpen={true}>
                {waitingVolunteers.map(v =>
                    <View key={v.id} style={style.card}>
                        <Text style={style.cardTitle}>{v.name}</Text>
                        <Text style={style.small}>Email: {v.email}</Text>
                        {v.phone !== '' && <Text style={style.small}>Phone: {v.phone}</Text>}
                        {v.area !== '' && <Text style={style.small}>Area: {v.area}</Text>}
                        <Text style={style.small}>18 or older: {v.isAdult ? 'yes' : 'no'}</Text>
                        <Text style={style.small}>Offers: {offerSummary(v)}</Text>
                        {v.canOffer.includes('transport') &&
                            <Text style={style.small}>
                                Driver's licence: {v.hasLicence ? 'yes' : 'no'} · Vehicle: {v.hasVehicle ? 'yes' : 'no'}
                            </Text>
                        }
                        <Text style={style.small}>
                            Vulnerable Sector Check: {v.hasCheck ? (v.checkVerified ? 'seen' : 'says yes, not seen yet') : 'no'}
                        </Text>
                        {v.availability.length > 0 &&
                            <Text style={style.small}>Free: {v.availability.map(a => labelFor(AVAILABILITY, a)).join(', ')}</Text>
                        }
                        {skillSummary(v) !== '' && <Text style={style.small}>Skills: {skillSummary(v)}</Text>}
                        {v.experience !== '' && <Text style={style.small}>Experience: {v.experience}</Text>}
                        {v.status === 'pending' &&
                            <View style={style.buttonRow}>
                                <Button primary text="Approve" style={{ flex: 1 }} disabled={reviewingId === v.id}
                                    onPress={() => review(v.id, () => props.setVolunteer(v.id, { status: 'approved' }))} />
                                <Button text="Decline" style={{ flex: 1 }} disabled={reviewingId === v.id}
                                    onPress={() => review(v.id, () => props.setVolunteer(v.id, { status: 'declined' }))} />
                            </View>
                        }
                        {v.hasCheck && !v.checkVerified &&
                            <Button text={v.hasLicence ? "I've seen their check and licence" : "I've seen their check"}
                                disabled={reviewingId === v.id}
                                onPress={() => review(v.id, () => props.setVolunteer(v.id, { checkVerified: true }))} />
                        }
                    </View>
                )}
            </Section>

            {/* ---- Offers ---- */}
            <Section title="Volunteer offers" count={waitingOffers.length} startOpen={true}>
                {waitingOffers.map(o =>
                    <View key={o.id} style={style.card}>
                        <Text style={style.cardTitle}>{offerTypeLabel(o.type)}</Text>
                        <Text style={style.body}>{o.description}</Text>
                        <Text style={style.small}>When: {o.when || 'Flexible'} · From: {props.volunteerName(o.volunteerId)}</Text>
                        <View style={style.buttonRow}>
                            <Button primary text="Approve" style={{ flex: 1 }} onPress={() => props.setOffer(o.id, { status: 'approved' })} />
                            <Button text="Decline" style={{ flex: 1 }} onPress={() => props.setOffer(o.id, { status: 'declined' })} />
                        </View>
                    </View>
                )}
            </Section>

            {/* ---- Who's on the team ---- */}
            <Section title="Admin team" count={approvedAdmins.length}>
                <View style={style.card}>
                    {approvedAdmins.map(a =>
                        <Text key={a.id} style={style.small}>
                            {a.name} · {workplaceLabel(a.workplace, a.listingId, listingName)} · {a.email}
                        </Text>
                    )}
                </View>
            </Section>
            <Section title="Shelter and service staff" count={approvedStaff.length}>
                <View style={style.card}>
                    {approvedStaff.map(x =>
                        <Text key={x.id} style={style.small}>
                            {x.name}{x.jobTitle ? ` (${x.jobTitle})` : ''} · {listingName(x.listingId)} · {x.email}
                        </Text>
                    )}
                </View>
            </Section>
            <Section title="Approved volunteers" count={approvedVolunteers.length} startOpen={false}>
                {approvedVolunteers.map(v =>
                    <View key={v.id} style={style.card}>
                        <Text style={style.cardTitle}>{v.name}</Text>
                        <Text style={style.small}>{v.email}{v.phone ? ` · ${v.phone}` : ''}{v.area ? ` · ${v.area}` : ''}</Text>
                        <Text style={style.small}>Offers: {offerSummary(v)}</Text>
                        {skillSummary(v) !== '' && <Text style={style.small}>Skills: {skillSummary(v)}</Text>}
                        <Text style={style.small}>
                            Police check: {v.hasCheck ? (v.checkVerified ? 'seen' : 'not seen yet') : 'no'}
                        </Text>
                    </View>
                )}
            </Section>
            {props.reloadAccounts && <Button text="Refresh accounts" textStyle={{ fontSize: 16 }}
                onPress={() => props.reloadAccounts()} />}

            {/* ---- All listings ---- */}
            <Section title="All listings" count={listings.length} startOpen={false}>
            {listings.map(l =>
                <View key={l.id} style={style.card}>
                    <Text style={style.cardTitle}>{l.name}</Text>
                    <Text style={style.small}>
                        {l.claimStatus === 'verified' ? 'Claimed by the organization' : l.claimStatus === 'pending' ? 'Claim pending' : 'Unclaimed (public info)'}
                    </Text>
                    {(l.category === 'shelter' || l.closure) &&
                        <Text style={style.small}>{describeAvailability('en', availability(l))}</Text>}
                    <Text style={style.small}>Info last checked: {l.lastChecked}</Text>
                    <Button text="Mark info re-checked today" textStyle={{ fontSize: 16 }}
                        onPress={() => props.markChecked(l.id)} />
                </View>
            )}
            </Section>

            {/* ---- Audit log ---- */}
            <Section title="Audit log" count={auditLog.length} showEmpty startOpen={false}>
            {auditLog.length === 0 && <Text style={style.small}>No admin actions yet.</Text>}
            {auditLog.slice(0, 30).map(e =>
                <Text key={e.id} style={style.small}>
                    {when(e.at)}: {e.who} ({adminOrgLabel(e.org)}) {e.action}
                </Text>
            )}
            </Section>

            {signOutError !== '' && <Text accessibilityRole="alert" style={style.notice}>{signOutError}</Text>}
            <Button text="Sign out" onPress={signOut} />
            <Text style={style.link} onPress={props.home}>Home</Text>
        </ScrollView>
    );
}

// Sign in, request admin access, check email, or see why you can't get in yet.
function AdminAccess(props) {
    const { account } = props;
    const [view, setView] = useState('signin'); // 'signin' | 'request' | 'check-email'
    const [sentTo, setSentTo] = useState('');
    const signedIn = account && account.status !== 'signed-out';
    // After signing in (or confirming with a code), signing out returns to sign-in.
    useEffect(() => { if (signedIn) setView('signin'); }, [signedIn]);

    if (account?.status === 'loading') {
        return <Text style={style.body}>Checking your account…</Text>;
    }
    if (account?.status === 'error') {
        return <AccountNotice title="Admin" email={props.email}
            message={`Your account could not be loaded. ${account.error || ''}`}
            refresh={props.refresh} signOut={props.signOut} home={props.home} />;
    }
    if (account && account.status !== 'signed-out') {
        const row = account.admin;
        let message;
        if (row?.status === 'pending') {
            message = `Your admin request (${workplaceLabel(row.workplace, row.listingId, id => props.listings.find(l => l.id === id)?.name || id)}) `
                + 'is waiting for another admin to approve it. Check back later.';
        } else if (row?.status === 'declined') {
            message = 'Your admin request was not approved. Contact the admin team if you think this is a mistake.';
        } else if (account.volunteer) {
            message = 'This is a volunteer account. Use the Volunteer screen, or sign out and use an admin account.';
        } else if (account.staff) {
            message = 'This is a shelter staff account. Use the Shelter screen, or sign out and use an admin account.';
        } else if (account.tablesMissing) {
            message = 'This account is not an admin. (The accounts tables are not set up yet: run supabase/accounts.sql.)';
        } else {
            message = 'This account is not an admin account.';
        }
        return <AccountNotice title="Admin" email={props.email} message={message}
            refresh={row?.status === 'pending' ? props.refresh : undefined}
            signOut={props.signOut} home={props.home} />;
    }

    if (view === 'check-email') {
        return <CheckEmail email={sentTo} resend={props.resend} verifyCode={props.verifyCode}
            goToSignIn={() => setView('signin')} home={props.home} />;
    }
    if (view === 'request') {
        return <RequestAdminAccess {...props}
            onSent={email => { setSentTo(email); setView('check-email'); }}
            onCancel={() => setView('signin')} />;
    }
    return <SignInForm title="Admin team sign-in" initialEmail={sentTo}
        intro="For the Fanshawe project team, the City, the police, and shelter and service staff."
        signIn={props.signIn}
        onNeedsCode={email => { setSentTo(email); setView('check-email'); }}
        switchText="Request admin access" onSwitch={() => setView('request')}
        home={props.home} />;
}

function RequestAdminAccess({ listings, signUp, onSent, onCancel, home }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [workplace, setWorkplace] = useState();
    const [listingId, setListingId] = useState();
    const [search, setSearch] = useState('');
    const [showProblems, setShowProblems] = useState(false);
    const { busy, error, run } = useAction();

    // Organizations that could have staff (not phone lines like 211).
    const orgs = listings.filter(l => !l.helplineOnly).sort((a, b) => a.name.localeCompare(b.name));
    const matches = orgs.filter(l => l.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 8);
    const chosen = orgs.find(l => l.id === listingId);

    const problems = [];
    if (!name.trim()) problems.push('Add your name.');
    if (!isValidEmail(email)) problems.push('Add a valid email address.');
    if (password.length < MIN_PASSWORD_LENGTH) problems.push(`Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (!workplace) problems.push('Pick where you work.');
    if (workplace === 'shelter' && !listingId) problems.push('Pick your shelter or service.');

    const submit = () => {
        if (problems.length) { setShowProblems(true); return; }
        run(async () => {
            await signUp({ email, password, name, workplace, listingId });
            onSent(email.trim());
        });
    };

    return (
        <View>
            <Text style={style.title}>Request admin access</Text>
            <Text style={style.small}>
                We'll email you a code to confirm your address. Then an existing admin checks that
                you work where you say before you can use the admin screen.
            </Text>

            <Text style={style.subtitle}>Your name</Text>
            <TextInput style={inputStyle} value={name} onChangeText={setName} autoComplete="name"
                accessibilityLabel="Your name" />
            <Text style={style.subtitle}>Work email</Text>
            <EmailInput value={email} onChange={setEmail} />
            <Text style={style.subtitle}>Password</Text>
            <PasswordInput value={password} onChange={setPassword} isNew />
            <Text style={style.small}>At least {MIN_PASSWORD_LENGTH} characters.</Text>

            <Text style={style.subtitle}>Where do you work?</Text>
            {WORKPLACES.map(w =>
                <Button key={w.value} text={(workplace === w.value ? '✓ ' : '') + w.label}
                    selected={workplace === w.value} textStyle={{ fontSize: 17 }}
                    onPress={() => setWorkplace(w.value)} />
            )}

            {workplace === 'shelter' &&
                <View style={style.card}>
                    <Text style={style.subtitle}>Which shelter or service?</Text>
                    {chosen && <Text style={style.body}>✓ {chosen.name}</Text>}
                    <TextInput style={inputStyle} value={search} onChangeText={setSearch}
                        placeholder="Search by name" accessibilityLabel="Search shelters and services" />
                    {matches.map(l =>
                        <Button key={l.id} text={(listingId === l.id ? '✓ ' : '') + l.name}
                            selected={listingId === l.id} textStyle={{ fontSize: 16 }}
                            onPress={() => setListingId(l.id)} />
                    )}
                    {matches.length === 0 && <Text style={style.small}>No match. Try another word.</Text>}
                </View>
            }

            {showProblems && problems.length > 0 &&
                <Text style={[style.notice, { color: palette.danger }]}>{problems.join('\n')}</Text>
            }
            <ErrorText text={error} />
            <Button primary text={busy ? 'Sending…' : 'Send request'} disabled={busy} onPress={submit} />
            <Button text="I already have an account" onPress={onCancel} />
            <Text style={style.link} onPress={home}>Home</Text>
        </View>
    );
}

const kindLabel = value => translate('en', 'cat.' + value);

// A suggested place: check it, then add it to the app (editing first) or not.
function SuggestionCard({ suggestion: x, listings, review, busy, add, dismiss }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(() => ({
        name: x.name,
        category: x.kinds.includes('bed') ? 'shelter' : 'service',
        offers: x.kinds,
        address: x.address,
        phone: x.phone,
        hours: x.hours,
        id: listingIdFromName(x.name),
    }));
    const set = (field, value) => setDraft({ ...draft, [field]: value });
    const idTaken = listings.some(l => l.id === draft.id);
    const idValid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.id);
    const similar = listings.filter(l => {
        const a = listingIdFromName(l.name), b = listingIdFromName(x.name);
        return a && b && (a.includes(b) || b.includes(a));
    });

    return (
        <View style={style.card}>
            <Text style={style.cardTitle}>{x.name}</Text>
            {x.kinds.length > 0 && <Text style={style.small}>Help: {x.kinds.map(kindLabel).join(', ')}</Text>}
            {x.address !== '' && <Text style={style.small}>Address: {x.address}</Text>}
            {x.phone !== '' && <Text style={style.small}>Phone: {x.phone}</Text>}
            {x.website !== '' && <Text style={style.small}>Website: {x.website}</Text>}
            {x.hours !== '' && <Text style={style.small}>Hours: {x.hours}</Text>}
            {x.whoFor !== '' && <Text style={style.small}>For: {x.whoFor}</Text>}
            {x.note !== '' && <Text style={style.body}>"{x.note}"</Text>}
            {x.fromOrganization && <Text style={style.small}>Sent by someone who works or volunteers there.</Text>}
            {x.contact !== '' && <Text style={style.small}>Contact them at: {x.contact}</Text>}
            <Text style={style.small}>Suggested {when(x.at)}</Text>
            {similar.length > 0 &&
                <Text style={style.notice}>Might already be listed: {similar.map(l => l.name).join(', ')}</Text>
            }

            {!editing
                ? <View style={style.buttonRow}>
                    <Button primary text="Add to the app" style={{ flex: 1 }} disabled={busy}
                        onPress={() => setEditing(true)} />
                    <Button text="Not adding" style={{ flex: 1 }} disabled={busy}
                        onPress={() => review(x.id, () => dismiss(x.id))} />
                </View>
                : <View>
                    <Text style={style.small}>
                        Check the details first (call them or look them up). It goes live as "call ahead",
                        with who it serves left as "ask". You can fill in more in the Supabase Table Editor.
                    </Text>
                    <Text style={style.subtitle}>Name</Text>
                    <TextInput style={inputStyle} value={draft.name} accessibilityLabel="Listing name"
                        onChangeText={v => setDraft({ ...draft, name: v, id: listingIdFromName(v) })} />
                    <Text style={style.subtitle}>Type</Text>
                    <View style={style.buttonRow}>
                        <Button text="Shelter (a place to sleep)" selected={draft.category === 'shelter'}
                            style={{ flex: 1 }} textStyle={{ fontSize: 15 }} onPress={() => set('category', 'shelter')} />
                        <Button text="Service" selected={draft.category === 'service'}
                            style={{ flex: 1 }} textStyle={{ fontSize: 15 }} onPress={() => set('category', 'service')} />
                    </View>
                    <Text style={style.subtitle}>Kinds of help</Text>
                    <MultiSelect value={draft.offers} onChange={v => set('offers', v)}
                        options={CATEGORIES.map(c => ({ value: c.value, label: kindLabel(c.value) }))} />
                    <Text style={style.subtitle}>Address</Text>
                    <TextInput style={inputStyle} value={draft.address} onChangeText={v => set('address', v)}
                        accessibilityLabel="Listing address" />
                    <Text style={style.subtitle}>Phone</Text>
                    <TextInput style={inputStyle} value={draft.phone} onChangeText={v => set('phone', v)}
                        keyboardType="phone-pad" accessibilityLabel="Listing phone" />
                    <Text style={style.subtitle}>Hours</Text>
                    <TextInput style={inputStyle} value={draft.hours} onChangeText={v => set('hours', v)}
                        accessibilityLabel="Listing hours" />
                    <Text style={style.subtitle}>Listing id</Text>
                    <TextInput style={inputStyle} value={draft.id} autoCapitalize="none"
                        onChangeText={v => set('id', v.toLowerCase())} accessibilityLabel="Listing id" />
                    {!idValid && <Text style={style.small}>Use lowercase letters, numbers and dashes.</Text>}
                    {idTaken && <Text style={style.small}>That id is already used. Change it a little.</Text>}
                    <View style={style.buttonRow}>
                        <Button primary text="Add listing" style={{ flex: 1 }}
                            disabled={busy || !draft.name.trim() || draft.offers.length === 0 || !idValid || idTaken}
                            onPress={() => review(x.id, () => add(x.id, draft))} />
                        <Button text="Back" style={{ flex: 1 }} onPress={() => setEditing(false)} />
                    </View>
                    {draft.offers.length === 0 && <Text style={style.small}>Pick at least one kind of help.</Text>}
                </View>
            }
        </View>
    );
}
