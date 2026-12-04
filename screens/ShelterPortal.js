import { useState, useEffect } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';

import Button from '../components/Button.js';
import CapacityEditor from '../components/CapacityEditor.js';
import {
    SignInForm, CheckEmail, AccountNotice, EmailInput, PasswordInput, ErrorText, useAction,
} from '../components/AccountForms.js';
import { isValidEmail, MIN_PASSWORD_LENGTH } from '../lib/accounts.js';
import { offerTypeLabel, isOverflowOffer } from '../data/volunteering.js';
import style, { palette } from '../style.js';

const inputStyle = {
    borderWidth: 2, borderColor: palette.border, borderRadius: 12,
    padding: 10, fontSize: 17, color: palette.text, backgroundColor: palette.surface, marginVertical: 6,
};

// For staff at shelters and services. Anyone can look up a listing, but to
// claim it and manage it staff create an account (confirmed with the emailed
// code), and an admin verifies they work there. (English only for now.)
export default (props) => {
    const { listings, offers, account, staff } = props;
    const [orgId, setOrgId] = useState();
    const [view, setView] = useState('browse'); // 'browse' | 'claim' | 'signin' | 'check-email'
    const [sentTo, setSentTo] = useState('');
    const [closeNote, setCloseNote] = useState('');
    const [confirming, setConfirming] = useState(); // overflow offer awaiting the safety confirmation
    const { error: saveError, run: save } = useAction();

    const signedIn = account && account.status !== 'signed-out';
    // After signing in, signing out returns to the listing picker.
    useEffect(() => { if (signedIn) setView('browse'); }, [signedIn]);

    const wrap = children =>
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>{children}</ScrollView>;

    // ================= Signed in =================
    if (signedIn) {
        if (account.status === 'loading') return wrap(<Text style={style.body}>Checking your account…</Text>);
        const notice = message => wrap(<AccountNotice title="Shelter and service staff" email={props.email}
            message={message} refresh={props.refresh} signOut={props.signOut} home={props.home} />);
        if (account.status === 'error') return notice(`Your account could not be loaded. ${account.error || ''}`);
        if (!staff) {
            return notice(account.admin
                ? 'This is an admin account. Staff sign in with the account they made when claiming their listing.'
                : account.volunteer
                    ? 'This is a volunteer account. Staff sign in with the account they made when claiming their listing.'
                    : account.tablesMissing
                        ? 'Staff accounts are not set up yet: run supabase/accounts.sql in Supabase.'
                        : 'This account is not linked to a shelter or service.');
        }
        const mine = listings.find(l => l.id === staff.listingId);
        const name = mine?.name || staff.listingId;
        if (staff.status === 'pending') {
            return notice(`Your claim of ${name} is waiting for an admin. They'll confirm you work there, `
                + 'for example by calling your published phone number. Check back later.');
        }
        if (staff.status === 'declined' || !mine) {
            return notice(`Your claim of ${name} was not approved. Contact the admin team if you think this is a mistake.`);
        }
        return <Manage {...props} org={mine} staff={staff} closeNote={closeNote} setCloseNote={setCloseNote}
            confirming={confirming} setConfirming={setConfirming} save={save} saveError={saveError} />;
    }

    // ================= Not signed in =================
    if (view === 'signin') {
        return wrap(<SignInForm title="Staff sign-in" initialEmail={sentTo}
            intro="Use the account you made when you claimed your listing."
            signIn={props.signIn}
            onNeedsCode={email => { setSentTo(email); setView('check-email'); }}
            switchText="Back to the list" onSwitch={() => setView('browse')} home={props.home} />);
    }
    if (view === 'check-email') {
        return wrap(<CheckEmail email={sentTo} resend={props.resend} verifyCode={props.verifyCode}
            goToSignIn={() => setView('signin')} home={props.home} />);
    }

    const org = listings.find(l => l.id === orgId);

    if (view === 'claim' && org) {
        return wrap(<ClaimForm org={org} signUp={props.signUp}
            onSent={email => { setSentTo(email); setView('check-email'); }}
            onCancel={() => setView('browse')} home={props.home} />);
    }

    // Step 1: pick your organization
    if (!org) {
        return wrap(<View>
            <Text style={style.title}>Shelter and service staff</Text>
            <Button primary text="Staff sign in" onPress={() => setView('signin')} />
            <Text style={style.subtitle}>New here? Find your organization to claim it</Text>
            {listings.filter(l => l.phones.length > 0 && !l.helplineOnly).map(l =>
                <Button key={l.id} text={l.name} onPress={() => setOrgId(l.id)} textStyle={{ fontSize: 17 }} />
            )}
            <Text style={style.link} onPress={props.home}>Home</Text>
        </View>);
    }

    // Step 2: claim it, or sign in if it's yours
    return wrap(<View>
        <Text style={style.title}>{org.name}</Text>
        {org.claimStatus === 'unclaimed' &&
            <View style={style.card}>
                <Text style={style.body}>
                    This listing was made from public information. Claim it to share bed availability,
                    put up a closed sign, and accept volunteer offers.
                </Text>
                <Text style={style.small}>
                    You'll make an account and confirm your email with a code. Then an admin checks that
                    you work here, for example by calling your published phone number.
                </Text>
                <Button primary text="Claim this listing" onPress={() => setView('claim')} />
            </View>
        }
        {org.claimStatus === 'pending' &&
            <Text style={style.notice}>
                Someone has asked to claim this listing and an admin is checking. If it was you, sign in to see
                where it's at. If you also work here, you can ask too.
            </Text>
        }
        {org.claimStatus === 'verified' &&
            <Text style={style.notice}>
                This listing is managed by its staff. Sign in to make changes, or ask for your own staff account.
            </Text>
        }
        {org.claimStatus !== 'unclaimed' &&
            <Button primary text="Ask for a staff account here" onPress={() => setView('claim')} />
        }
        <Button text="Staff sign in" onPress={() => setView('signin')} />
        <Button text="Pick another organization" onPress={() => setOrgId(undefined)} />
        <Text style={style.link} onPress={props.home}>Home</Text>
    </View>);
}

// Create a staff account for this listing (this is the claim).
function ClaimForm({ org, signUp, onSent, onCancel, home }) {
    const [name, setName] = useState('');
    const [jobTitle, setJobTitle] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [showProblems, setShowProblems] = useState(false);
    const { busy, error, run } = useAction();

    const problems = [];
    if (!name.trim()) problems.push('Add your name.');
    if (!isValidEmail(email)) problems.push('Add a valid email address.');
    if (password.length < MIN_PASSWORD_LENGTH) problems.push(`Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`);

    const submit = () => {
        if (problems.length) { setShowProblems(true); return; }
        run(async () => {
            await signUp({ email, password, name, jobTitle, phone, listingId: org.id });
            onSent(email.trim());
        });
    };

    return (
        <View>
            <Text style={style.title}>Claim {org.name}</Text>
            <Text style={style.small}>
                We'll email you a code to confirm your address. An admin then checks that you work here
                before you can make changes.
            </Text>
            <Text style={style.subtitle}>Your name</Text>
            <TextInput style={inputStyle} value={name} onChangeText={setName} autoComplete="name"
                accessibilityLabel="Your name" />
            <Text style={style.subtitle}>Your role (optional)</Text>
            <TextInput style={inputStyle} value={jobTitle} onChangeText={setJobTitle}
                placeholder="e.g. Intake coordinator" accessibilityLabel="Your role" />
            <Text style={style.subtitle}>Work email</Text>
            <EmailInput value={email} onChange={setEmail} />
            <Text style={style.subtitle}>Work phone (optional)</Text>
            <TextInput style={inputStyle} value={phone} onChangeText={setPhone} keyboardType="phone-pad"
                autoComplete="tel" accessibilityLabel="Phone" />
            <Text style={style.subtitle}>Password</Text>
            <PasswordInput value={password} onChange={setPassword} isNew />
            <Text style={style.small}>At least {MIN_PASSWORD_LENGTH} characters.</Text>

            {showProblems && problems.length > 0 &&
                <Text style={[style.notice, { color: palette.danger }]}>{problems.join('\n')}</Text>
            }
            <ErrorText text={error} />
            <Button primary text={busy ? 'Sending…' : 'Send claim'} disabled={busy} onPress={submit} />
            <Button text="Back" onPress={onCancel} />
            <Text style={style.link} onPress={home}>Home</Text>
        </View>
    );
}

// Approved staff: manage your own listing.
function Manage(props) {
    const { org, staff, offers, closeNote, setCloseNote, confirming, setConfirming, save, saveError } = props;
    const verified = true; // approved staff of this listing
    const isShelter = org.category === 'shelter';
    const open = offers.filter(o => o.status === 'approved');
    const regularOffers = open.filter(o => !isOverflowOffer(o.type));
    const overflowOffers = open.filter(o => isOverflowOffer(o.type));
    const myOffers = offers.filter(o => o.acceptedBy === org.id && o.status === 'accepted');

    const offerCard = (o, overflow) =>
        <View key={o.id} style={style.card}>
            <Text style={style.cardTitle}>{offerTypeLabel(o.type)}</Text>
            <Text style={style.body}>{o.description}</Text>
            <Text style={style.small}>When: {o.when || 'Flexible'}</Text>
            <Text style={style.small}>From: {props.volunteerName(o.volunteerId)}</Text>
            {props.volunteerSkills(o.volunteerId) !== '' &&
                <Text style={style.small}>Skills: {props.volunteerSkills(o.volunteerId)}</Text>
            }
            {confirming === o.id
                ? <View>
                    <Text style={style.notice}>
                        Only ask this volunteer for help if you're full and you believe the guest poses no
                        danger to them. Your organization stays responsible for the referral.
                    </Text>
                    <Button primary text="I confirm: ask for help" onPress={() => { props.acceptOffer(o.id, org.id); setConfirming(undefined); }} />
                    <Button text="Cancel" onPress={() => setConfirming(undefined)} />
                </View>
                : <Button primary text={overflow ? "We're full: ask for help" : 'Accept and coordinate'}
                    onPress={() => overflow ? setConfirming(o.id) : props.acceptOffer(o.id, org.id)} />
            }
        </View>;

    return (
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
            <Text style={style.title}>{org.name}</Text>

            <Text style={style.small}>Signed in as {staff.name}{staff.jobTitle ? `, ${staff.jobTitle}` : ''}</Text>
            <ErrorText text={saveError} />

            {/* Temporary closed sign, for any verified organization */}
            {verified &&
                <View style={style.card}>
                    <Text style={style.subtitle}>Temporarily closed?</Text>
                    {org.closure
                        ? <View>
                            <Text style={[style.badge, style.badgeFull]}>
                                {org.closure.note ? `Closed for now: ${org.closure.note}` : 'Closed for now'}
                            </Text>
                            <Button primary text="We're open again" onPress={() => save(() => props.setClosure(org.id, null))} />
                        </View>
                        : <View>
                            <Text style={style.small}>People will see a red "Closed for now" sign until you remove it.</Text>
                            <TextInput style={inputStyle} value={closeNote} onChangeText={setCloseNote}
                                placeholder="Reason or when you'll reopen (optional)" />
                            <Button text="Put up a closed sign" onPress={() => save(async () => {
                                await props.setClosure(org.id, { note: closeNote.trim(), since: Date.now() });
                                setCloseNote('');
                            })} />
                        </View>
                    }
                </View>
            }

            {verified && isShelter &&
                <View style={style.card}>
                    <CapacityEditor key={org.id + org.capacity.updatedAt} listing={org}
                        onSave={capacity => save(() => props.updateCapacity(org.id, capacity))} />
                </View>
            }

            {verified &&
                <View>
                    <Text style={style.subtitle}>Volunteer offers</Text>
                    {regularOffers.length === 0 && <Text style={style.small}>No open offers right now.</Text>}
                    {regularOffers.map(o => offerCard(o, false))}

                    {isShelter &&
                        <View>
                            <Text style={style.subtitle}>If you're full: volunteer beds and showers</Text>
                            <Text style={style.small}>
                                These volunteers are approved and have a police check an admin has seen.
                            </Text>
                            {overflowOffers.length === 0 && <Text style={style.small}>None right now.</Text>}
                            {overflowOffers.map(o => offerCard(o, true))}
                        </View>
                    }

                    {myOffers.length > 0 && <Text style={style.subtitle}>Offers you accepted</Text>}
                    {myOffers.map(o =>
                        <View key={o.id} style={style.card}>
                            <Text style={style.cardTitle}>{offerTypeLabel(o.type)}</Text>
                            <Text style={style.body}>{o.description}</Text>
                            <Text style={style.small}>
                                Contact {props.volunteerName(o.volunteerId)}: {props.volunteerContact(o.volunteerId)}
                            </Text>
                            <Button text="Mark as done" onPress={() => props.finishOffer(o.id)} />
                        </View>
                    )}
                </View>
            }

            <Button text="Sign out" onPress={() => save(props.signOut)} />
            <Text style={style.link} onPress={props.home}>Home</Text>
        </ScrollView>
    );
}
