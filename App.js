import { useState, useEffect } from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { mapSupabaseListings } from './lib/listings.js';
import Modal from './components/Modal.js';
import Header from './components/Header.js';
import ShelterDetails from './components/prompts/ShelterDetails.js';
import ReportProblem from './components/prompts/ReportProblem.js';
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
import { LanguageContext, translate } from './i18n/index.js';

import style from './style.js';

SplashScreen.preventAutoHideAsync();

// Saved on this phone only: the person's filters, hidden places and language.
const STORAGE_KEY = 'safe-night-london/person';

// Public listings and reports use Supabase. Staff workflows, volunteer data,
// offers, and the admin audit log remain local prototype state.
function App() {

    const [fontsLoaded, fontError] = useFonts({
        'Bitcount': require('./assets/fonts/Bitcount.ttf'),
    });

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
    const [auditLog, setAuditLog] = useState([]);
    const [authUser, setAuthUser] = useState(null);
    const [nextID, setNextID] = useState(1);
    const [currentVolunteerId, setCurrentVolunteerId] = useState();

    const admin = authUser?.app_metadata?.role === 'admin'
        ? {
            id: authUser.id,
            name: authUser.app_metadata.name || authUser.email,
            org: authUser.app_metadata.org,
        }
        : undefined;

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
    const updateVolunteer = (id, changes) =>
        setVolunteers(vs => vs.map(v => v.id === id ? { ...v, ...changes } : v));
    const updateOffer = (id, changes) =>
        setOffers(os => os.map(o => o.id === id ? { ...o, ...changes } : o));

    const listingName = id => listings.find(l => l.id === id)?.name || id;
    const volunteerName = id => volunteers.find(v => v.id === id)?.name || 'Unknown';
    const volunteerContact = id => volunteers.find(v => v.id === id)?.contact || '';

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

    const signInAdmin = async ({ email, password }) => {
        if (!supabase) throw new Error('Supabase is not configured.');
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user?.app_metadata?.role !== 'admin') {
            await supabase.auth.signOut();
            throw new Error('This account is not authorized to access the admin panel.');
        }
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
            home={home}
        />;
    } else if (screen === 'shelter') {
        content = <ShelterPortal
            listings={listings}
            offers={offers}
            requestClaim={id => updateListing(id, { claimStatus: 'pending' })}
            updateCapacity={(id, capacity) => updateListing(id, { capacity })}
            setClosure={(id, closure) => updateListing(id, { closure })}
            acceptOffer={(offerId, orgId) => updateOffer(offerId, { status: 'accepted', acceptedBy: orgId })}
            finishOffer={offerId => updateOffer(offerId, { status: 'done' })}
            volunteerName={volunteerName}
            volunteerContact={volunteerContact}
            volunteerSkills={id => skillSummary(volunteers.find(v => v.id === id))}
            home={home}
        />;
    } else if (screen === 'volunteer') {
        content = <VolunteerPortal
            volunteer={volunteers.find(v => v.id === currentVolunteerId)}
            offers={offers}
            signUp={form => {
                const id = newId('vol');
                setVolunteers([...volunteers, { ...form, id, checkVerified: false, status: 'pending' }]);
                setCurrentVolunteerId(id);
            }}
            submitOffer={({ type, description, when }) => {
                const volunteer = volunteers.find(v => v.id === currentVolunteerId);
                if (!canSubmitOffer(volunteer, type) || !description) return;
                setOffers([...offers, { id: newId('offer'), volunteerId: volunteer.id, type, description, when, status: 'pending' }]);
            }}
            orgName={listingName}
            home={home}
        />;
    } else if (screen === 'admin') {
        content = <AdminPanel
            admin={admin}
            signIn={signInAdmin}
            signOut={async () => {
                if (!supabase) return;
                const { error } = await supabase.auth.signOut();
                if (error) throw error;
            }}
            listings={listings}
            volunteers={volunteers}
            offers={offers}
            reports={[...localReports, ...reports]}
            reportsStatus={reportsStatus}
            reportsError={reportsError}
            auditLog={auditLog}
            setClaim={(id, claimStatus) => {
                updateListing(id, { claimStatus });
                logAdmin(`${claimStatus === 'verified' ? 'verified' : 'rejected'} the claim for ${listingName(id)}`);
            }}
            setVolunteer={(id, changes) => {
                updateVolunteer(id, changes);
                logAdmin(changes.status
                    ? `${changes.status} volunteer ${volunteerName(id)}`
                    : `confirmed the police check of ${volunteerName(id)}`);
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
