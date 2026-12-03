import { useState } from 'react';
import { ScrollView, View, Text, TextInput } from 'react-native';

import Button from '../components/Button.js';
import CapacityEditor from '../components/CapacityEditor.js';
import { offerTypeLabel, isOverflowOffer } from '../data/volunteering.js';
import style, { palette } from '../style.js';

const inputStyle = {
    borderWidth: 2, borderColor: palette.border, borderRadius: 12,
    padding: 10, fontSize: 17, color: palette.text, backgroundColor: palette.surface, marginVertical: 6,
};

// For staff at shelters and services. In a real release each organization
// would sign in; here you pick which one you are. (English only for now.)
export default (props) => {
    const { listings, offers } = props;
    const [orgId, setOrgId] = useState();
    const [closeNote, setCloseNote] = useState('');
    const [confirming, setConfirming] = useState(); // overflow offer awaiting the safety confirmation
    const org = listings.find(l => l.id === orgId);

    // Step 1: pick your organization
    if (!org) {
        return (
            <ScrollView style={style.scrollView} contentContainerStyle={style.screen}>
                <Text style={style.title}>Which organization are you with?</Text>
                <Text style={style.small}>Prototype: in the real app, staff would sign in instead of choosing.</Text>
                {listings.filter(l => l.phones.length > 0 && !l.helplineOnly).map(l =>
                    <Button key={l.id} text={l.name} onPress={() => setOrgId(l.id)} textStyle={{ fontSize: 17 }} />
                )}
                <Text style={style.link} onPress={props.home}>Home</Text>
            </ScrollView>
        );
    }

    const verified = org.claimStatus === 'verified';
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

            {/* Step 2: claim the listing */}
            {org.claimStatus === 'unclaimed' &&
                <View style={style.card}>
                    <Text style={style.body}>
                        This listing was made from public information. Claim it to correct your details,
                        share bed availability, put up a closed sign, and accept volunteer offers.
                    </Text>
                    <Button primary text="Claim this listing" onPress={() => props.requestClaim(org.id)} />
                </View>
            }
            {org.claimStatus === 'pending' &&
                <Text style={style.notice}>
                    Claim sent. An admin will confirm it's really you, for example by calling your published phone number.
                </Text>
            }

            {/* Temporary closed sign, for any verified organization */}
            {verified &&
                <View style={style.card}>
                    <Text style={style.subtitle}>Temporarily closed?</Text>
                    {org.closure
                        ? <View>
                            <Text style={[style.badge, style.badgeFull]}>
                                {org.closure.note ? `Closed for now: ${org.closure.note}` : 'Closed for now'}
                            </Text>
                            <Button primary text="We're open again" onPress={() => props.setClosure(org.id, null)} />
                        </View>
                        : <View>
                            <Text style={style.small}>People will see a red "Closed for now" sign until you remove it.</Text>
                            <TextInput style={inputStyle} value={closeNote} onChangeText={setCloseNote}
                                placeholder="Reason or when you'll reopen (optional)" />
                            <Button text="Put up a closed sign" onPress={() => {
                                props.setClosure(org.id, { note: closeNote.trim(), since: Date.now() });
                                setCloseNote('');
                            }} />
                        </View>
                    }
                </View>
            }

            {verified && isShelter &&
                <View style={style.card}>
                    <CapacityEditor key={org.id + org.capacity.updatedAt} listing={org}
                        onSave={capacity => props.updateCapacity(org.id, capacity)} />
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

            <Button text="Switch organization" onPress={() => setOrgId(undefined)} />
            <Text style={style.link} onPress={props.home}>Home</Text>
        </ScrollView>
    );
}
