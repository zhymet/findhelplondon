import { useState, useEffect } from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { mapSupabaseListings } from './lib/listings.js';
import * as accounts from './lib/accounts.js';
import * as suggestionsApi from './lib/suggestions.js';
import Modal from './components/Modal.js';
import Header from './components/Header.js';
import ShelterDetails from './components/prompts/ShelterDetails.js';
import ReportProblem from './components/prompts/ReportProblem.js';
import SuggestPlace from './components/prompts/SuggestPlace.js';
import Confirm from './components/prompts/Confirm.js';

import Home from './screens/Home.js';
import NeedsFinder from './screens/NeedsFinder.js';
import Results from './screens/Results.js';
import ShelterPortal from './screens/ShelterPortal.js';
import VolunteerPortal from './screens/VolunteerPortal.js';
import AdminPanel from './screens/AdminPanel.js';

import seedListings from './data/listings.js';
import questions, { tidyAnswers } from './data/questions.js';
import { canSubmitOffer, skillSummary, offerTypeLabel } from './data/volunteering.js';
import { workplaceLabel } from './data/admins.js';
import { LanguageContext, translate } from './i18n/index.js';

import style from './style.js';

SplashScreen.preventAutoHideAsync();

// Saved on this phone only: the person's filters, hidden places and language.
const STORAGE_KEY = 'safe-night-london/person';

// Public listings, reports, and admin/volunteer accounts use Supabase.
// Shelter staff workflows, volunteer offers, and the admin audit log remain
// local prototype state.
function App() {

    // Load the icon font before hiding the splash screen, so icons don't pop in.
    const [fontsLoaded, fontError] = useFonts(Ionicons.font);

    // ---- Saved on the phone ----
    const [storageLoaded, setStorageLoaded] = useState(false);
    const [lang, setLang] = useState('en');
    const [answers, setAnswers] = useState({});
    const [hiddenIds, setHiddenIds] = useState([]);
    const t = (key, params) => translate(lang, key, params);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY)
            .then(raw => {
                if (!raw) return;
                const saved = JSON.parse(raw);
                if (saved.lang) setLang(saved.lang);
                if (saved.answers) setAnswers(saved.answers);
                if (saved.hiddenIds) setHiddenIds(saved.hiddenIds);
            })
            .catch(() => {}) // a broken save shouldn't stop the app
            .finally(() => setStorageLoaded(true));
    }, []);

    useEffect(() => {
        if (!storageLoaded) return;
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, answers, hiddenIds })).catch(() => {});
    }, [storageLoaded, lang, answers, hiddenIds]);

    useEffect(() => {
        if ((fontsLoaded || fontError) && storageLoaded) SplashScreen.hideAsync();
    }, [fontsLoaded, fontError, storageLoaded]);

    // ---- Which screen is showing ----
    // 'home' | 'finder' | 'results' | 'shelter' | 'volunteer' | 'admin'
    const [screen, setScreen] = useState('home');
    const home = () => setScreen('home');
    const [finderKey, setFinderKey] = useState(0); // restart the question flow from question 1

    const startQuestions = () => { setFinderKey(finderKey + 1); setScreen('finder'); };

    // ---- Shared data ----
    const [listings, setListings] = useState(seedListings);
    const [listingsStatus, setListingsStatus] = useState(
        isSupabaseConfigured ? 'loading' : 'unconfigured',
    );
    const [volunteers, setVolunteers] = useState([]);
    const [offers, setOffers] = useState([]);
    const [reports, setReports] = useState([]);
    const [localReports, setLocalReports] = useState([]);
    const [reportsStatus, setReportsStatus] = useState('idle');
    const [reportsError, setReportsError] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionsError, setSuggestionsError] = useState('');
    const [auditLog, setAuditLog] = useState([]);
    const [authUser, setAuthUser] = useState(null);
    const [nextID, setNextID] = useState(1);

    // The signed-in person's rows in public.admins / public.volunteers.
    // status: 'signed-out' | 'loading' | 'ready' | 'error'
    const [account, setAccount] = useState({ status: 'signed-out', admin: null, volunteer: null, staff: null });
    // Everyone's admin rows, for approved admins on the admin page.
    const [adminTeam, setAdminTeam] = useState([]);
    // Shelter/service staff accounts (listing claims), for the admin page.
    const [staffList, setStaffList] = useState([]);
    const [accountsError, setAccountsError] = useState('');

    const listingName = id => listings.find(l => l.id === id)?.name || id;

    let admin;
    if (account.admin?.status === 'approved') {
        const row = account.admin;
        admin = {
            id: row.id,
            name: row.name,
            org: workplaceLabel(row.workplace, row.listingId, listingName),
            workplace: row.workplace,
            listingId: row.listingId,
        };
    } else if (account.tablesMissing && authUser?.app_metadata?.role === 'admin') {
        // accounts.sql not run yet: fall back to the admin role set by adminaccount.sql
        admin = {
            id: authUser.id,
            name: authUser.app_metadata.name || authUser.email,
            org: workplaceLabel(authUser.app_metadata.org, authUser.app_metadata.org, listingName),
        };
    }
    const myVolunteer = account.volunteer || undefined;

    useEffect(() => {
        if (!supabase) return undefined;

        let active = true;
        supabase.auth.getSession().then(({ data, error }) => {
            if (error) throw error;
            if (active) setAuthUser(data.session?.user ?? null);
        }).catch(error => {
            console.error('Failed to restore Supabase auth session.', error);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setAuthUser(session?.user ?? null);
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    // Load the signed-in person's admin / volunteer rows.
    const loadAccount = async (userId = authUser?.id) => {
        if (!userId) {
            setAccount({ status: 'signed-out', admin: null, volunteer: null, staff: null });
            return;
        }
        try {
            const mine = await accounts.loadMyAccount(userId);
            setAccount({ status: 'ready', ...mine });
        } catch (error) {
            console.error('Failed to load account.', error);
            setAccount({ status: 'error', admin: null, volunteer: null, staff: null, error: error.message });
        }
    };

    useEffect(() => {
        if (!authUser) {
            setAccount({ status: 'signed-out', admin: null, volunteer: null, staff: null });
            return;
        }
        setAccount(a => ({ ...a, status: 'loading' }));
        loadAccount(authUser.id);
    }, [authUser?.id]);

    useEffect(() => {
        if (!supabase) return undefined;

        let active = true;
        const loadListings = async () => {
            const { data, error } = await supabase
                .from('public_listings')
                .select('*')
                .order('name');
            if (error) throw error;

            const remoteListings = mapSupabaseListings(data);
            if (active) {
                setListings(remoteListings);
                setListingsStatus('ready');
            }
        };

        loadListings().catch(error => {
            console.error('Failed to load listings from Supabase.', error);
            if (active) setListingsStatus('error');
        });

        return () => { active = false; };
    }, []);

    // Admin page: everyone's admin and volunteer rows.
    const loadAccountLists = async () => {
        setAccountsError('');
        try {
            const [team, vols, staff] = await Promise.all([
                accounts.loadAdmins(), accounts.loadVolunteers(), accounts.loadStaff(),
            ]);
            setAdminTeam(team);
            setVolunteers(vols);
            setStaffList(staff);
        } catch (error) {
            console.error('Failed to load admin and volunteer accounts.', error);
            setAccountsError(error.message);
        }
    };

    useEffect(() => {
        if (screen !== 'admin' || !admin || account.tablesMissing) {
            if (!admin) {
                setAdminTeam([]);
                setVolunteers([]);
                setStaffList([]);
            }
            return;
        }
        loadAccountLists();
    }, [screen, admin?.id, account.tablesMissing]);

    // Admin page: suggested places.
    useEffect(() => {
        if (screen !== 'admin' || !admin) {
            if (!admin) setSuggestions([]);
            return undefined;
        }
        let active = true;
        setSuggestionsError('');
        suggestionsApi.loadSuggestions()
            .then(rows => { if (active) setSuggestions(rows); })
            .catch(error => {
                console.error('Failed to load suggestions.', error);
                if (active) setSuggestionsError(error.message);
            });
        return () => { active = false; };
    }, [screen, admin?.id]);

    useEffect(() => {
        if (screen !== 'admin' || !admin) {
            if (!admin) {
                setReports([]);
                setReportsStatus('idle');
                setReportsError('');
            }
            return undefined;
        }

        let active = true;
        setReportsStatus('loading');
        setReportsError('');
        supabase.from('reports')
            .select('id, listing_id, reason, note, status, created_at, closed_by')
            .order('created_at', { ascending: false })
            .then(({ data, error }) => {
                if (error) throw error;
                if (active) {
                    setReports(data.map(report => ({
                        id: report.id,
                        listingId: report.listing_id,
                        reason: report.reason,
                        note: report.note,
                        status: report.status,
                        at: Date.parse(report.created_at),
                        closedBy: report.closed_by,
                    })));
                    setReportsStatus('ready');
                }
            })
            .catch(error => {
                console.error('Failed to load information reports.', error);
                if (active) {
                    setReportsError(error.message);
                    setReportsStatus('error');
                }
            });

        return () => { active = false; };
    }, [screen, admin?.id]);

    const newId = prefix => {
        setNextID(n => n + 1);
        return `${prefix}-${nextID}-${Date.now()}`;
    };

    const updateListing = (id, changes) =>
        setListings(ls => ls.map(l => l.id === id ? { ...l, ...changes } : l));
    const replaceVolunteer = row =>
        setVolunteers(vs => vs.map(v => v.id === row.id ? row : v));
    const updateOffer = (id, changes) =>
        setOffers(os => os.map(o => o.id === id ? { ...o, ...changes } : o));

    // Volunteers known in this session: everyone (for admins) plus yourself.
    const findVolunteer = id => volunteers.find(v => v.id === id) || (myVolunteer?.id === id ? myVolunteer : undefined);
    const volunteerName = id => findVolunteer(id)?.name || 'Unknown';
    const volunteerContact = id => findVolunteer(id)?.contact || '';

    // Every admin action is logged with who did it.
    const logAdmin = action => setAuditLog(log => [
        { id: newId('log'), at: Date.now(), who: admin?.name, org: admin?.org, action },
        ...log,
    ]);

    // ---- Filters ----
    const removeFilter = (id, value) => {
        const next = { ...answers };
        if (Array.isArray(next[id])) next[id] = next[id].filter(v => v !== value);
        else delete next[id];
        setAnswers(tidyAnswers(questions, next));
    };

    // ---- Modal State (same pattern as the original project) ----
    const [modalVisible, setModalVisible] = useState(false);
    const [modalContentKey, setModalContentKey] = useState();
    const [selectedListing, setSelectedListing] = useState();
    const closeModal = () => setModalVisible(false);

    const [suggestRound, setSuggestRound] = useState(0); // fresh form each time
    const openSuggest = () => {
        setSuggestRound(n => n + 1);
        setModalContentKey('suggest');
        setModalVisible(true);
    };

    const showDetails = listing => {
        setSelectedListing(listing);
        setModalContentKey('details');
        setModalVisible(true);
    };

    const submitReport = async ({ reason, note }) => {
        const report = {
            id: newId('local-report'),
            listingId: selectedListing.id,
            reason,
            note,
            status: 'open',
            at: Date.now(),
            localOnly: true,
        };

        try {
            if (!supabase) throw new Error('Supabase is not configured.');
            const { error } = await supabase.from('reports').insert({
                listing_id: selectedListing.id,
                reason,
                note,
            });
            if (error) throw error;
            return { synced: true };
        } catch (error) {
            const reportsTableMissing = error?.code === 'PGRST205'
                && error?.message?.includes('public.reports');
            if (!reportsTableMissing) {
                console.error('Report was not synced to Supabase; keeping it in local app state.', error);
            }
            setLocalReports(current => [report, ...current]);
            return { synced: false };
        }
    };

    // Shared by the admin and volunteer screens.
    const accountProps = {
        account,
        email: authUser?.email,
        signIn: accounts.signIn,
        signOut: accounts.signOut,
        resend: accounts.resendConfirmation,
        verifyCode: accounts.verifyEmailCode,
        refresh: () => loadAccount(),
    };

    // ---- Screens ----
    let content;
    if (screen === 'home') {
        content = <Home
            go={setScreen}
            listings={listings}
            startQuestions={startQuestions}
            hasSavedSearch={Object.keys(answers).length > 0}
            openSavedSearch={() => setScreen('results')}
            showAll={() => { setAnswers({}); setScreen('results'); }}
            browse={need => { setAnswers({ need }); setScreen('results'); }}
            suggest={openSuggest}
        />;
    } else if (screen === 'finder') {
        content = <NeedsFinder
            key={finderKey}
            questions={questions}
            answers={answers}
            setAnswers={setAnswers}
            onDone={final => { setAnswers(final); setScreen('results'); }}
            onBack={home}
        />;
    } else if (screen === 'results') {
        content = <Results
            questions={questions}
            listings={listings}
            answers={answers}
            hiddenIds={hiddenIds}
            showDetails={showDetails}
            removeFilter={removeFilter}
            edit={startQuestions}
            clear={() => setAnswers({})}
            unhideAll={() => setHiddenIds([])}
            suggest={openSuggest}
            home={home}
        />;
    } else if (screen === 'shelter') {
        content = <ShelterPortal
            {...accountProps}
            staff={account.staff}
            signUp={async details => {
                await accounts.signUpStaff(details);
                updateListing(details.listingId, { claimStatus: 'pending' });
            }}
            listings={listings}
            offers={offers}
            updateCapacity={async (id, capacity) => {
                await accounts.setListingCapacity(id, capacity);
                updateListing(id, { capacity });
            }}
            setClosure={async (id, closure) => {
                await accounts.setListingClosure(id, closure);
                updateListing(id, { closure });
            }}
            acceptOffer={(offerId, orgId) => updateOffer(offerId, { status: 'accepted', acceptedBy: orgId })}
            finishOffer={offerId => updateOffer(offerId, { status: 'done' })}
            volunteerName={volunteerName}
            volunteerContact={volunteerContact}
            volunteerSkills={id => skillSummary(findVolunteer(id))}
            home={home}
        />;
    } else if (screen === 'volunteer') {
        content = <VolunteerPortal
            {...accountProps}
            volunteer={myVolunteer}
            offers={offers}
            signUp={accounts.signUpVolunteer}
            submitOffer={({ type, description, when }) => {
                if (!canSubmitOffer(myVolunteer, type) || !description) return;
                setOffers([...offers, { id: newId('offer'), volunteerId: myVolunteer.id, type, description, when, status: 'pending' }]);
            }}
            orgName={listingName}
            home={home}
        />;
    } else if (screen === 'admin') {
        content = <AdminPanel
            {...accountProps}
            admin={admin}
            signUp={accounts.signUpAdmin}
            listings={listings}
            adminTeam={adminTeam}
            staffList={staffList}
            reviewStaff={async (id, decision) => {
                const row = await accounts.reviewStaff(id, decision);
                const next = staffList.map(x => x.id === row.id ? row : x);
                setStaffList(next);
                const others = next.filter(x => x.listingId === row.listingId);
                updateListing(row.listingId, {
                    claimStatus: others.some(x => x.status === 'approved') ? 'verified'
                        : others.some(x => x.status === 'pending') ? 'pending' : 'unclaimed',
                });
                logAdmin(`${decision} ${row.name}'s claim of ${listingName(row.listingId)}`);
            }}
            accountsError={accountsError}
            reloadAccounts={loadAccountLists}
            reviewAdmin={async (id, decision) => {
                const row = await accounts.reviewAdmin(id, decision);
                setAdminTeam(team => team.map(a => a.id === row.id ? row : a));
                logAdmin(`${decision} ${row.name} as an admin (${workplaceLabel(row.workplace, row.listingId, listingName)})`);
            }}
            volunteers={volunteers}
            offers={offers}
            reports={[...localReports, ...reports]}
            reportsStatus={reportsStatus}
            reportsError={reportsError}
            auditLog={auditLog}
            suggestions={suggestions}
            suggestionsError={suggestionsError}
            dismissSuggestion={async id => {
                const row = await suggestionsApi.dismissSuggestion(id, admin.name);
                setSuggestions(list => list.map(x => x.id === row.id ? row : x));
                logAdmin(`decided not to add the suggested place "${row.name}"`);
            }}
            addSuggestion={async (id, listing) => {
                const added = await suggestionsApi.addListingFromSuggestion(id, listing);
                setListings(ls => [...ls, added].sort((a, b) => a.name.localeCompare(b.name)));
                setSuggestions(list => list.map(x => x.id === id
                    ? { ...x, status: 'added', listingId: added.id, closedBy: admin.name } : x));
                logAdmin(`added ${added.name} from a suggestion`);
            }}
            setVolunteer={async (id, changes) => {
                const row = changes.status
                    ? await accounts.reviewVolunteer(id, changes.status)
                    : await accounts.confirmVolunteerCheck(id);
                replaceVolunteer(row);
                logAdmin(changes.status
                    ? `${changes.status} volunteer ${row.name}`
                    : `confirmed the police check of ${row.name}`);
            }}
            setOffer={(id, changes) => {
                updateOffer(id, changes);
                const o = offers.find(x => x.id === id);
                logAdmin(`${changes.status} ${volunteerName(o?.volunteerId)}'s offer: ${offerTypeLabel(o?.type)}`);
            }}
            setReport={(id, status) => {
                if (!supabase || !admin) throw new Error('Admin authentication is required.');
                if (localReports.some(report => report.id === id)) {
                    throw new Error('This report exists only in this app session and is not in Supabase.');
                }
                return supabase.from('reports')
                    .update({ status, closed_by: admin.name })
                    .eq('id', id)
                    .select('id, status, closed_by')
                    .single()
                    .then(({ data, error }) => {
                        if (error) throw error;
                        setReports(rs => rs.map(r => r.id === data.id
                            ? { ...r, status: data.status, closedBy: data.closed_by }
                            : r));
                        const report = reports.find(r => r.id === id);
                        logAdmin(`marked a report about ${listingName(report?.listingId)} as ${status}`);
                    });
            }}
            markChecked={id => {
                updateListing(id, { lastChecked: new Date().toISOString().slice(0, 10) });
                logAdmin(`re-checked the info for ${listingName(id)}`);
            }}
            volunteerName={volunteerName}
            home={home}
        />;
    }

    return (
        <LanguageContext.Provider value={{ lang, setLang }}>
            <SafeAreaProvider>
                <SafeAreaView style={style.app}>
                    <StatusBar style="dark" />

                    <Header
                        screen={screen}
                        onNavigate={target => target === 'finder' ? startQuestions() : setScreen(target)}
                    />
                    {listingsStatus !== 'ready' &&
                        <Text style={style.dataStatus}>{t(`listings.${listingsStatus}`)}</Text>
                    }
                    {content}

                    <Modal visible={modalVisible} onRequestClose={closeModal}
                        content={
                            {
                                'details': <ShelterDetails
                                    listing={selectedListing}
                                    answers={answers}
                                    hide={() => setModalContentKey('confirm-hide')}
                                    report={() => setModalContentKey('report')}
                                    close={closeModal}
                                />,
                                'confirm-hide': <Confirm
                                    message={t('hide.title', { name: selectedListing?.name })}
                                    detail={t('hide.detail')}
                                    yesText={t('hide.yes')}
                                    noText={t('common.cancel')}
                                    yes={() => { setHiddenIds([...hiddenIds, selectedListing.id]); closeModal(); }}
                                    no={closeModal}
                                />,
                                'suggest': <SuggestPlace
                                    key={suggestRound}
                                    send={suggestionsApi.submitSuggestion}
                                    close={closeModal}
                                />,
                                'report': <ReportProblem
                                    listing={selectedListing}
                                    send={submitReport}
                                    close={closeModal}
                                />,
                            }[modalContentKey]
                        }
                    />
                </SafeAreaView>
            </SafeAreaProvider>
        </LanguageContext.Provider>
    );
}

export default App;
