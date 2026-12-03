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

export const adminOrgLabel = value => ADMIN_ORGS.find(o => o.value === value)?.label || value;
