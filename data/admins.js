// Who can use the admin panel. In the real app each person gets their own
// login and an admin adds or removes them; here you pick one at sign-in.
//
// Every admin action is written to the audit log with the person's name and
// organization, so the team can see who changed what.
//
// Note: the app stores no information about people seeking help (no names,
// no locations, reports are anonymous). The most personal data an admin can
// see is volunteer sign-up details.

export const ADMIN_ORGS = [
    { value: 'fanshawe', label: 'Fanshawe College project team' },
    { value: 'city', label: 'City of London' },
    { value: 'police', label: 'London Police Service' },
];

// Choices on the "Request admin access" form. 'shelter' also asks which
// shelter or service (a listing id), stored in admins.listing_id.
export const WORKPLACES = [
    ...ADMIN_ORGS,
    { value: 'shelter', label: 'A shelter or service' },
];

export const adminOrgLabel = value => ADMIN_ORGS.find(o => o.value === value)?.label || value;

// "City of London", or the shelter's name for shelter staff.
export const workplaceLabel = (workplace, listingId, listingName = id => id) =>
    workplace === 'shelter' ? listingName(listingId) : adminOrgLabel(workplace);

export const STAFF_STATUS_LABELS = {
    pending: 'Claim waiting for admin approval',
    approved: 'Approved',
    declined: 'Claim not approved',
};

export const ADMIN_STATUS_LABELS = {
    pending: 'Waiting for approval',
    approved: 'Approved',
    declined: 'Not approved',
};
