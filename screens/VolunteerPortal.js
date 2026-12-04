import { useState, useEffect } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';

import Button from '../components/Button.js';
import MultiSelect from '../components/MultiSelect.js';
import {
    SignInForm, CheckEmail, AccountNotice, EmailInput, PasswordInput, ErrorText, useAction,
} from '../components/AccountForms.js';
import {
    OFFER_TYPES, SKILLS, AVAILABILITY,
    OFFER_STATUS_LABELS, VOLUNTEER_STATUS_LABELS,
    offerTypeLabel, offerSummary, offerBlockedReason, signUpProblems, skillSummary, labelFor,
    needsCheckQuestion, isOverflowOffer,
} from '../data/volunteering.js';
import style, { palette } from '../style.js';

const inputStyle = {
    borderWidth: 2, borderColor: palette.border, borderRadius: 12,
    padding: 10, fontSize: 18, color: palette.text, backgroundColor: palette.surface, marginVertical: 6,
};

// Yes/no toggle that reads as a sentence.
const Toggle = ({ on, onPress, text }) =>
    <Button text={(on ? '✓ ' : '') + text} selected={on} onPress={onPress} textStyle={{ fontSize: 17 }} />;

const EMPTY_FORM = {
    name: '', email: '', password: '', phone: '', area: '', isAdult: false,
    canOffer: [], otherOffer: '', hasLicence: false, hasVehicle: false, hasCheck: false,
    availability: [], skills: [], languages: '', otherSkills: '', experience: '',
};

// For volunteers: sign up, wait for approval, then offer help.
// Offers go to verified shelters and services, never straight to the public.
export default (props) => {
    const { volunteer, offers, account } = props;

    const [view, setView] = useState('signup'); // 'signup' | 'signin' | 'check-email'
    const [sentTo, setSentTo] = useState('');
    const { busy, error, run } = useAction();
    const signedIn = account && account.status !== 'signed-out';
    // After signing in, signing out returns to the sign-in form.
    useEffect(() => { if (signedIn) setView('signin'); }, [signedIn]);
    const [form, setForm] = useState(EMPTY_FORM);
    const [showProblems, setShowProblems] = useState(false);
    const set = (field, value) => setForm({ ...form, [field]: value });
    const flip = field => set(field, !form[field]);

    // ---- Offer form ----
    const [type, setType] = useState();
    const [description, setDescription] = useState('');
    const [when, setWhen] = useState('');

    const wrap = children =>
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>{children}</ScrollView>;

    // ================= Signed in, but not an approved volunteer view =================
    if (!volunteer && account && account.status !== 'signed-out') {
        if (account.status === 'loading') return wrap(<Text style={style.body}>Checking your account…</Text>);
        const message = account.status === 'error'
            ? `Your account could not be loaded. ${account.error || ''}`
            : account.admin
                ? 'This is an admin account. Use the Admin screen, or sign out to use a volunteer account.'
                : account.staff
                    ? 'This is a shelter staff account. Use the Shelter screen, or sign out to use a volunteer account.'
                : account.tablesMissing
                    ? 'Volunteer accounts are not set up yet: run supabase/accounts.sql in Supabase.'
                    : 'This account has no volunteer details.';
        return wrap(<AccountNotice title="Volunteer" email={props.email} message={message}
            refresh={account.status === 'error' ? props.refresh : undefined}
            signOut={props.signOut} home={props.home} />);
    }

    // ================= Not signed in =================
    if (!volunteer && view === 'signin') {
        return wrap(<SignInForm title="Volunteer sign-in" initialEmail={sentTo || form.email}
            signIn={props.signIn} switchText="New volunteer? Sign up" onSwitch={() => setView('signup')}
            onNeedsCode={email => { setSentTo(email); setView('check-email'); }}
            home={props.home} />);
    }
    if (!volunteer && view === 'check-email') {
        return wrap(<CheckEmail email={sentTo} resend={props.resend} verifyCode={props.verifyCode}
            goToSignIn={() => setView('signin')} home={props.home} />);
    }

    // ================= Sign-up =================
    if (!volunteer) {
        const problems = signUpProblems(form);
        const offersRides = form.canOffer.includes('transport');

        const submit = () => {
            if (problems.length) { setShowProblems(true); return; }
            run(async () => {
                await props.signUp({
                    ...form,
                    otherOffer: form.canOffer.includes('other') ? form.otherOffer : '',
                    languages: form.skills.includes('languages') ? form.languages : '',
                    // Only keep driving answers if they offered rides
                    hasLicence: offersRides && form.hasLicence,
                    hasVehicle: offersRides && form.hasVehicle,
                    hasCheck: needsCheckQuestion(form.canOffer) && form.hasCheck,
                });
                setSentTo(form.email.trim());
                setForm(EMPTY_FORM);
                setShowProblems(false);
                setView('check-email');
            });
        };

        return (
            <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
                <Text style={style.title}>Volunteer sign-up</Text>
                <Text style={style.body}>
                    Your offers go to local shelters and outreach teams, who coordinate with you.
                    We'll email you a code to confirm your address, then an admin reviews every new volunteer.
                </Text>
                <Button text="Already signed up? Sign in" onPress={() => setView('signin')} />

                {/* ---- About you ---- */}
                <Text style={style.subtitle}>Your name</Text>
                <TextInput style={inputStyle} value={form.name} onChangeText={v => set('name', v)}
                    autoComplete="name" accessibilityLabel="Your name" />

                <Text style={style.subtitle}>Email</Text>
                <EmailInput value={form.email} onChange={v => set('email', v)} />
                <Text style={style.subtitle}>Password</Text>
                <PasswordInput value={form.password} onChange={v => set('password', v)} isNew />
                <Text style={style.small}>At least 8 characters.</Text>

                <Text style={style.subtitle}>Phone (optional)</Text>
                <Text style={style.small}>Your phone and email are only shared with a shelter after it accepts one of your offers.</Text>
                <TextInput style={inputStyle} value={form.phone} onChangeText={v => set('phone', v)}
                    keyboardType="phone-pad" autoComplete="tel" accessibilityLabel="Phone" />

                <Text style={style.subtitle}>Part of London you're in (optional)</Text>
                <TextInput style={inputStyle} value={form.area} onChangeText={v => set('area', v)}
                    placeholder="e.g. Old East Village" />

                <Toggle on={form.isAdult} onPress={() => flip('isAdult')} text="I am 18 or older" />

                {/* ---- What you can offer ---- */}
                <Text style={style.subtitle}>What can you offer?</Text>
                <MultiSelect options={OFFER_TYPES} value={form.canOffer} onChange={v => set('canOffer', v)} />
                {form.canOffer.includes('other') &&
                    <TextInput style={inputStyle} value={form.otherOffer} onChangeText={v => set('otherOffer', v)}
                        placeholder="What else can you offer?" accessibilityLabel="What else can you offer?" />
                }

                {offersRides &&
                    <View style={style.card}>
                        <Text style={style.subtitle}>For rides</Text>
                        <Toggle on={form.hasLicence} onPress={() => flip('hasLicence')}
                            text="I have a valid driver's licence" />
                        <Toggle on={form.hasVehicle} onPress={() => flip('hasVehicle')}
                            text="I have a vehicle I can use" />
                    </View>
                }
                {needsCheckQuestion(form.canOffer) &&
                    <View style={style.card}>
                        <Text style={style.subtitle}>Police check</Text>
                        <Toggle on={form.hasCheck} onPress={() => flip('hasCheck')}
                            text="I have a current Vulnerable Sector Check" />
                        <Text style={style.small}>
                            Rides, a place to stay and showers all need a Vulnerable Sector Check, which you
                            get from the police where you live. An admin will ask to see it (and your licence,
                            for rides) before you can make these offers.
                        </Text>
                    </View>
                }
                {form.canOffer.some(isOverflowOffer) &&
                    <Text style={style.notice}>
                        Offers of a place to stay or a shower go to shelters, not the public. A shelter that
                        is full may ask you for help, and only refers someone they believe is safe for you to host.
                    </Text>
                }

                <Text style={style.subtitle}>When are you usually free?</Text>
                <MultiSelect options={AVAILABILITY} value={form.availability} onChange={v => set('availability', v)} />

                {/* ---- Extra skills ---- */}
                <Text style={style.subtitle}>Extra skills that might help (optional)</Text>
                <MultiSelect options={SKILLS} value={form.skills} onChange={v => set('skills', v)} />
                {form.skills.includes('languages') &&
                    <TextInput style={inputStyle} value={form.languages} onChangeText={v => set('languages', v)}
                        placeholder="Which languages?" />
                }
                <TextInput style={inputStyle} value={form.otherSkills} onChangeText={v => set('otherSkills', v)}
                    placeholder="Other skills (optional)" />

                <Text style={style.subtitle}>Volunteer experience (optional)</Text>
                <TextInput style={[inputStyle, { minHeight: 70 }]} multiline value={form.experience}
                    onChangeText={v => set('experience', v)}
                    placeholder="e.g. 2 years at a food bank" />

                {showProblems && problems.length > 0 &&
                    <Text style={[style.notice, { color: palette.danger }]}>{problems.join('\n')}</Text>
                }
                <ErrorText text={error} />
                <Button primary text={busy ? 'Signing up…' : 'Sign up'} disabled={busy} onPress={submit} />
                <Text style={style.small}>
                    We never ask for your SIN, health information or ID numbers in the app.
                </Text>
                <Text style={style.link} onPress={props.home}>Home</Text>
            </ScrollView>
        );
    }

    // ================= Signed in =================
    const myOffers = offers.filter(o => o.volunteerId === volunteer.id);
    const offerTypes = OFFER_TYPES.filter(t => volunteer.canOffer.includes(t.value) || t.value === 'other');
    const blocked = type ? offerBlockedReason(volunteer, type) : null;

    const submit = () => {
        props.submitOffer({ type, description: description.trim(), when: when.trim() });
        setType(undefined);
        setDescription('');
        setWhen('');
    };

    return (
        <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
            <Text style={style.title}>Hi, {volunteer.name}</Text>
            <Text style={style.small}>Account: {VOLUNTEER_STATUS_LABELS[volunteer.status]}</Text>
            <Text style={style.small}>You can offer: {offerSummary(volunteer)}</Text>
            {skillSummary(volunteer) !== '' &&
                <Text style={style.small}>Your skills: {skillSummary(volunteer)}</Text>
            }
            {volunteer.availability.length > 0 &&
                <Text style={style.small}>
                    Usually free: {volunteer.availability.map(a => labelFor(AVAILABILITY, a)).join(', ')}
                </Text>
            }

            {volunteer.status === 'pending' &&
                <View>
                    <Text style={style.notice}>
                        Thanks for signing up. An admin will review your account before you can make offers.
                    </Text>
                    <Button text={busy ? 'Checking…' : 'Check again'} disabled={busy} onPress={() => run(props.refresh)} />
                </View>
            }
            {volunteer.status === 'declined' &&
                <Text style={style.notice}>Your account wasn't approved. Contact the admin team if you think this is a mistake.</Text>
            }

            {volunteer.status === 'approved' &&
                <View style={style.card}>
                    <Text style={style.subtitle}>Offer help</Text>
                    {offerTypes.map(t =>
                        <Button key={t.value} text={t.label} selected={type === t.value}
                            onPress={() => setType(t.value)} textStyle={{ fontSize: 17 }} />
                    )}

                    {blocked && <Text style={style.notice}>{blocked}</Text>}

                    {type && !blocked &&
                        <View>
                            <Text style={style.subtitle}>What can you offer?</Text>
                            <TextInput style={[inputStyle, { minHeight: 80 }]} multiline
                                value={description} onChangeText={setDescription}
                                placeholder="e.g. 20 winter coats, sizes M-XL" />
                            <Text style={style.subtitle}>When?</Text>
                            <TextInput style={inputStyle} value={when} onChangeText={setWhen}
                                placeholder="e.g. weekday evenings" />
                            <Button primary text="Send offer" disabled={!description.trim()} onPress={submit} />
                        </View>
                    }
                </View>
            }

            {myOffers.length > 0 && <Text style={style.subtitle}>Your offers</Text>}
            {myOffers.map(o =>
                <View key={o.id} style={style.card}>
                    <Text style={style.cardTitle}>{offerTypeLabel(o.type)}</Text>
                    <Text style={style.body}>{o.description}</Text>
                    <Text style={style.small}>{OFFER_STATUS_LABELS[o.status]}
                        {o.status === 'accepted' ? `: ${props.orgName(o.acceptedBy)} will contact you` : ''}</Text>
                </View>
            )}

            <ErrorText text={error} />
            <Button text="Sign out" disabled={busy} onPress={() => run(props.signOut)} />
            <Text style={style.link} onPress={props.home}>Home</Text>
        </ScrollView>
    );
}
