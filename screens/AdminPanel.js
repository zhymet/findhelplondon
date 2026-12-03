import { useState } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';

import Button from '../components/Button.js';
import { availability, isStale, openBedTotal } from '../logic/matching.js';
import { offerTypeLabel, skillSummary, labelFor, AVAILABILITY } from '../data/volunteering.js';
import { adminOrgLabel } from '../data/admins.js';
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
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [signInError, setSignInError] = useState('');
    const [signingIn, setSigningIn] = useState(false);
    const [reportError, setReportError] = useState('');
    const [updatingReportId, setUpdatingReportId] = useState();
    const [signOutError, setSignOutError] = useState('');

    // ---- Sign in ----
    if (!admin) {
        const submitSignIn = async () => {
            setSigningIn(true);
            setSignInError('');
            try {
                await props.signIn({ email: email.trim(), password });
            } catch (error) {
                console.error('Admin sign-in failed.', error);
                setSignInError(error.message || 'Sign-in failed. Check your credentials and admin access.');
            } finally {
                setSigningIn(false);
            }
        };

        return (
            <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
                <Text style={style.title}>Admin team sign-in</Text>
                <Text style={style.small}>
                    Sign in with an admin account authorized in Supabase.
                </Text>
                <Text style={style.subtitle}>Email</Text>
                <TextInput value={email} onChangeText={setEmail} autoCapitalize="none"
                    keyboardType="email-address" autoComplete="email"
                    style={{ borderWidth: 2, borderColor: palette.border, borderRadius: 12, padding: 10, fontSize: 18, color: palette.text, backgroundColor: palette.surface }} />
                <Text style={style.subtitle}>Password</Text>
                <TextInput value={password} onChangeText={setPassword} secureTextEntry
                    autoComplete="password"
                    style={{ borderWidth: 2, borderColor: palette.border, borderRadius: 12, padding: 10, fontSize: 18, color: palette.text, backgroundColor: palette.surface }} />
                {signInError !== '' && <Text accessibilityRole="alert" style={style.notice}>{signInError}</Text>}
                <Button primary text={signingIn ? 'Signing in…' : 'Sign in'}
                    disabled={!email.trim() || !password || signingIn} onPress={submitSignIn} />
                <Text style={style.link} onPress={props.home}>Home</Text>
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

    const listingName = id => listings.find(l => l.id === id)?.name || id;
    const openReports = reports.filter(r => r.status === 'open');
    const claims = listings.filter(l => l.claimStatus === 'pending');
    const waitingVolunteers = volunteers.filter(v => v.status === 'pending' || (v.hasCheck && !v.checkVerified && v.status === 'approved'));
    const waitingOffers = offers.filter(o => o.status === 'pending');
    const shelters = listings.filter(l => l.category === 'shelter');
    const sharing = shelters.filter(l => l.capacity.mode !== 'none');
    const stale = sharing.filter(l => isStale(l.capacity));
    const closed = listings.filter(l => l.closure);

    const nothingWaiting = openReports.length + claims.length + waitingVolunteers.length + waitingOffers.length === 0;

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
            {props.reportsStatus === 'ready' && nothingWaiting &&
                <Text style={style.small}>Nothing waiting for review.</Text>
            }

            {/* ---- Reports from the public ---- */}
            {openReports.length > 0 && <Text style={style.subtitle}>Reports of wrong info</Text>}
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

            {/* ---- Shelter claims ---- */}
            {claims.length > 0 && <Text style={style.subtitle}>Listing claims</Text>}
            {claims.map(l =>
                <View key={l.id} style={style.card}>
                    <Text style={style.cardTitle}>{l.name}</Text>
                    <Text style={style.small}>
                        Before approving, call the published number ({l.phones[0]?.number.replace(',', ' ext ')})
                        to confirm the request is real.
                    </Text>
                    <View style={style.buttonRow}>
                        <Button primary text="Verify" style={{ flex: 1 }} onPress={() => props.setClaim(l.id, 'verified')} />
                        <Button text="Reject" style={{ flex: 1 }} onPress={() => props.setClaim(l.id, 'unclaimed')} />
                    </View>
                </View>
            )}

            {/* ---- Volunteers ---- */}
            {waitingVolunteers.length > 0 && <Text style={style.subtitle}>Volunteers</Text>}
            {waitingVolunteers.map(v =>
                <View key={v.id} style={style.card}>
                    <Text style={style.cardTitle}>{v.name}</Text>
                    <Text style={style.small}>Contact: {v.contact}</Text>
                    {v.area !== '' && <Text style={style.small}>Area: {v.area}</Text>}
                    <Text style={style.small}>18 or older: {v.isAdult ? 'yes' : 'no'}</Text>
                    <Text style={style.small}>Offers: {v.canOffer.map(offerTypeLabel).join(', ')}</Text>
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
                            <Button primary text="Approve" style={{ flex: 1 }} onPress={() => props.setVolunteer(v.id, { status: 'approved' })} />
                            <Button text="Decline" style={{ flex: 1 }} onPress={() => props.setVolunteer(v.id, { status: 'declined' })} />
                        </View>
                    }
                    {v.hasCheck && !v.checkVerified &&
                        <Button text={v.hasLicence ? "I've seen their check and licence" : "I've seen their check"}
                            onPress={() => props.setVolunteer(v.id, { checkVerified: true })} />
                    }
                </View>
            )}

            {/* ---- Offers ---- */}
            {waitingOffers.length > 0 && <Text style={style.subtitle}>Volunteer offers</Text>}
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

            {/* ---- All listings ---- */}
            <Text style={style.subtitle}>All listings</Text>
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

            {/* ---- Audit log ---- */}
            <Text style={style.subtitle}>Audit log</Text>
            {auditLog.length === 0 && <Text style={style.small}>No admin actions yet.</Text>}
            {auditLog.slice(0, 30).map(e =>
                <Text key={e.id} style={style.small}>
                    {when(e.at)}: {e.who} ({adminOrgLabel(e.org)}) {e.action}
                </Text>
            )}

            {signOutError !== '' && <Text accessibilityRole="alert" style={style.notice}>{signOutError}</Text>}
            <Button text="Sign out" onPress={signOut} />
            <Text style={style.link} onPress={props.home}>Home</Text>
        </ScrollView>
    );
}
